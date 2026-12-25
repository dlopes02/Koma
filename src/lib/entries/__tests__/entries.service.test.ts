import { afterEach, describe, expect, it, vi } from 'vitest';

const { transactionMock } = vi.hoisted(() => ({
  transactionMock: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: {
    transaction: transactionMock,
  },
}));

import {
  createUserEntry,
  EntryConflictError,
  EntryValidationError,
  isPgUniqueViolation,
  resolveCreateProgress,
  resolveEntryUpdate,
  serializeUserEntry,
} from '../entries.service';

describe('entries.service', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('serializeUserEntry', () => {
    it('serializes entry and media records to UserEntryDTO with ISO updatedAt', () => {
      const updatedAt = new Date('2026-01-15T12:30:00.000Z');
      const dto = serializeUserEntry({
        entry: {
          id: 'entry-1',
          status: 'watching',
          progress: 5,
          score: 8,
          review: 'Muito bom.',
          updatedAt,
        },
        media: {
          id: 'media-1',
          externalId: '1396',
          source: 'tmdb',
          type: 'tv',
          title: 'Breaking Bad',
          posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
          releaseYear: 2008,
          totalEpisodes: 62,
        },
      });

      expect(dto).toEqual({
        id: 'entry-1',
        status: 'watching',
        progress: 5,
        score: 8,
        review: 'Muito bom.',
        updatedAt: '2026-01-15T12:30:00.000Z',
        media: {
          id: 'media-1',
          externalId: '1396',
          source: 'tmdb',
          type: 'tv',
          title: 'Breaking Bad',
          posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
          releaseYear: 2008,
          totalEpisodes: 62,
        },
      });
    });
  });

  describe('isPgUniqueViolation', () => {
    it('detects Postgres 23505 on top-level error or nested cause', () => {
      expect(isPgUniqueViolation({ code: '23505' })).toBe(true);
      expect(
        isPgUniqueViolation(
          new Error('wrapper', { cause: { code: '23505' } }),
        ),
      ).toBe(true);
      expect(isPgUniqueViolation({ code: '22P02' })).toBe(false);
      expect(isPgUniqueViolation(null)).toBe(false);
    });
  });

  describe('resolveCreateProgress', () => {
    it('auto-fills progress when status is completed and progress is 0', () => {
      expect(resolveCreateProgress('completed', 0, 28)).toBe(28);
      expect(resolveCreateProgress('completed', 0, null)).toBe(0);
    });

    it('throws EntryValidationError when progress exceeds totalEpisodes', () => {
      expect(() => resolveCreateProgress('watching', 29, 28)).toThrow(
        EntryValidationError,
      );
    });
  });

  describe('resolveEntryUpdate', () => {
    const baseExisting = {
      status: 'watching' as const,
      progress: 11,
      score: null,
      review: null,
    };

    it('auto-transitions status to completed when progress reaches totalEpisodes without explicit status', () => {
      const next = resolveEntryUpdate(baseExisting, 12, { progress: 12 });
      expect(next.status).toBe('completed');
      expect(next.progress).toBe(12);
    });

    it('respects explicit status even when progress equals totalEpisodes', () => {
      const next = resolveEntryUpdate(baseExisting, 12, {
        progress: 12,
        status: 'watching',
      });
      expect(next.status).toBe('watching');
      expect(next.progress).toBe(12);
    });

    it('auto-fills progress when transitioning from 0 to completed without explicit progress', () => {
      const next = resolveEntryUpdate(
        { status: 'planned', progress: 0, score: null, review: null },
        24,
        { status: 'completed' },
      );
      expect(next.status).toBe('completed');
      expect(next.progress).toBe(24);
    });

    it('throws EntryValidationError when nextProgress exceeds totalEpisodes', () => {
      expect(() =>
        resolveEntryUpdate(baseExisting, 12, { progress: 13 }),
      ).toThrow(EntryValidationError);
    });
  });

  describe('createUserEntry', () => {
    it('hydrates totalEpisodes for TMDB TV shows outside the DB transaction and persists the entry', async () => {
      const getTvTotalEpisodes = vi.fn().mockResolvedValueOnce(62);
      const now = new Date('2026-02-01T10:00:00.000Z');

      const mediaInsertValues: unknown[] = [];
      const entryInsertValues: unknown[] = [];
      let insertCallCount = 0;

      transactionMock.mockImplementationOnce(async (callback) => {
        const tx = {
          insert: vi.fn(() => {
            insertCallCount += 1;
            if (insertCallCount === 1) {
              return {
                values: (val: unknown) => {
                  mediaInsertValues.push(val);
                  return {
                    onConflictDoUpdate: () => ({
                      returning: async () => [
                        {
                          id: 'media-uuid-1',
                          externalId: '1396',
                          source: 'tmdb',
                          type: 'tv',
                          title: 'Breaking Bad',
                          posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
                          releaseYear: 2008,
                          totalEpisodes: 62,
                          updatedAt: now,
                        },
                      ],
                    }),
                  };
                },
              };
            }

            return {
              values: (val: unknown) => {
                entryInsertValues.push(val);
                return {
                  returning: async () => [
                    {
                      id: 'entry-uuid-1',
                      userId: 'user-uuid-1',
                      mediaItemId: 'media-uuid-1',
                      status: 'completed',
                      progress: 62,
                      score: 10,
                      review: null,
                      updatedAt: now,
                    },
                  ],
                };
              },
            };
          }),
        };

        return callback(tx);
      });

      const result = await createUserEntry(
        'user-uuid-1',
        {
          media: {
            externalId: '1396',
            source: 'tmdb',
            type: 'tv',
            title: 'Breaking Bad',
            posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
            releaseYear: 2008,
            totalEpisodes: null,
          },
          status: 'completed',
          progress: 0,
          score: 10,
          review: null,
        },
        { tmdbAdapter: { getTvTotalEpisodes } },
      );

      expect(getTvTotalEpisodes).toHaveBeenCalledWith('1396', undefined);
      expect(mediaInsertValues[0]).toMatchObject({ totalEpisodes: 62 });
      expect(entryInsertValues[0]).toMatchObject({
        status: 'completed',
        progress: 62,
      });
      expect(result.media.totalEpisodes).toBe(62);
      expect(result.progress).toBe(62);
    });

    it('maps PostgreSQL unique violation (23505) to EntryConflictError', async () => {
      transactionMock.mockRejectedValueOnce(
        new Error('duplicate key', { cause: { code: '23505' } }),
      );

      await expect(
        createUserEntry('user-uuid-1', {
          media: {
            externalId: '27205',
            source: 'tmdb',
            type: 'movie',
            title: 'Inception',
            posterUrl: null,
            releaseYear: 2010,
            totalEpisodes: 1,
          },
          status: 'planned',
          progress: 0,
          score: null,
          review: null,
        }),
      ).rejects.toBeInstanceOf(EntryConflictError);
    });
  });
});
