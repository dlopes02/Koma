import { afterEach, describe, expect, it, vi } from 'vitest';

const { selectMock, listUserEntriesMock } = vi.hoisted(() => ({
  selectMock: vi.fn(),
  listUserEntriesMock: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: {
    select: selectMock,
  },
}));

vi.mock('@/lib/entries/entries.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/entries/entries.service')>();
  return {
    ...actual,
    listUserEntries: listUserEntriesMock,
  };
});

import {
  buildUserProfileStatsDTO,
  findPublicUserByUsername,
  getPublicUserProfile,
  getUserProfileHighlights,
  getUserProfileStats,
  normalizeAverageScore,
  UserNotFoundError,
} from '../profile.service';

describe('profile.service', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('normalizeAverageScore', () => {
    it('returns rounded number to 2 decimal places when ratedCount > 0', () => {
      expect(normalizeAverageScore('8.456', 5)).toBe(8.46);
      expect(normalizeAverageScore(9.1, 2)).toBe(9.1);
    });

    it('returns null when ratedCount is 0 or average is null', () => {
      expect(normalizeAverageScore(null, 0)).toBeNull();
      expect(normalizeAverageScore('8.50', 0)).toBeNull();
    });
  });

  describe('findPublicUserByUsername', () => {
    it('resolves user case-insensitively with bio and never exposes email or sensitive columns', async () => {
      const createdAt = new Date('2026-01-10T15:00:00.000Z');
      let capturedProjection: Record<string, unknown> | undefined;

      selectMock.mockImplementationOnce(
        (projection: Record<string, unknown>) => {
          capturedProjection = projection;
          return {
            from: () => ({
              where: () => ({
                limit: async () => [
                  {
                    id: 'user-uuid-1',
                    name: 'David Koma',
                    username: 'David_Koma',
                    avatarUrl: null,
                    bio: 'Cinema de autor e anime.',
                    createdAt,
                  },
                ],
              }),
            }),
          };
        },
      );

      const result = await findPublicUserByUsername('  david_koma  ');

      expect(capturedProjection).toBeDefined();
      expect(Object.keys(capturedProjection ?? {})).toEqual([
        'id',
        'name',
        'username',
        'avatarUrl',
        'bio',
        'createdAt',
      ]);
      expect(capturedProjection).not.toHaveProperty('email');
      expect(capturedProjection).not.toHaveProperty('emailVerified');

      expect(result).toEqual({
        id: 'user-uuid-1',
        name: 'David Koma',
        username: 'David_Koma',
        avatarUrl: null,
        bio: 'Cinema de autor e anime.',
        createdAt: '2026-01-10T15:00:00.000Z',
      });
      expect(JSON.stringify(result)).not.toContain('email');
    });

    it('returns null when user does not exist or username is blank', async () => {
      expect(await findPublicUserByUsername('   ')).toBeNull();
      expect(selectMock).not.toHaveBeenCalled();

      selectMock.mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }));

      expect(await findPublicUserByUsername('ghost_user')).toBeNull();
    });
  });

  describe('getUserProfileStats & buildUserProfileStatsDTO', () => {
    it('executes the 4 SQL aggregations including scoreSum and normalizes missing buckets to zero', async () => {
      let queryCall = 0;
      selectMock.mockImplementation(() => {
        queryCall += 1;
        if (queryCall === 1) {
          return {
            from: () => ({
              where: async () => [
                {
                  totalEntries: 12,
                  totalEpisodesWatched: 148,
                  ratedCount: 5,
                  scoreSum: 42,
                  averageScore: '8.40',
                },
              ],
            }),
          };
        }

        if (queryCall === 2) {
          return {
            from: () => ({
              where: () => ({
                groupBy: async () => [
                  { status: 'completed', count: 7 },
                  { status: 'watching', count: 5 },
                ],
              }),
            }),
          };
        }

        if (queryCall === 3) {
          return {
            from: () => ({
              innerJoin: () => ({
                where: () => ({
                  groupBy: async () => [
                    { type: 'anime', count: 8 },
                    { type: 'movie', count: 4 },
                  ],
                }),
              }),
            }),
          };
        }

        return {
          from: () => ({
            where: () => ({
              groupBy: () => ({
                orderBy: async () => [
                  { score: 8, count: 3 },
                  { score: 9, count: 2 },
                ],
              }),
            }),
          }),
        };
      });

      const stats = await getUserProfileStats('user-uuid-1');

      expect(selectMock).toHaveBeenCalledTimes(4);
      expect(stats).toEqual({
        totalEntries: 12,
        totalEpisodesWatched: 148,
        averageScore: 8.4,
        ratedCount: 5,
        scoreSum: 42,
        byStatus: {
          watching: 5,
          completed: 7,
          planned: 0,
          dropped: 0,
        },
        byType: {
          movie: 4,
          tv: 0,
          anime: 8,
        },
        scoreDistribution: [
          { score: 1, count: 0 },
          { score: 2, count: 0 },
          { score: 3, count: 0 },
          { score: 4, count: 0 },
          { score: 5, count: 0 },
          { score: 6, count: 0 },
          { score: 7, count: 0 },
          { score: 8, count: 3 },
          { score: 9, count: 2 },
          { score: 10, count: 0 },
        ],
      });
    });

    it('handles an empty library with null averageScore, zero scoreSum and 10 zeroed score buckets', () => {
      const emptyStats = buildUserProfileStatsDTO({
        totalsRow: {
          totalEntries: 0,
          totalEpisodesWatched: 0,
          ratedCount: 0,
          scoreSum: 0,
          averageScore: null,
        },
        statusRows: [],
        typeRows: [],
        scoreRows: [],
      });

      expect(emptyStats.totalEntries).toBe(0);
      expect(emptyStats.totalEpisodesWatched).toBe(0);
      expect(emptyStats.averageScore).toBeNull();
      expect(emptyStats.ratedCount).toBe(0);
      expect(emptyStats.scoreSum).toBe(0);
      expect(emptyStats.byStatus).toEqual({
        watching: 0,
        completed: 0,
        planned: 0,
        dropped: 0,
      });
      expect(emptyStats.byType).toEqual({
        movie: 0,
        tv: 0,
        anime: 0,
      });
      expect(emptyStats.scoreDistribution).toHaveLength(10);
      expect(emptyStats.scoreDistribution.every((b) => b.count === 0)).toBe(
        true,
      );
    });
  });

  describe('getUserProfileHighlights', () => {
    it('returns top rated serialized entries up to limit', async () => {
      const updatedAt = new Date('2026-04-01T12:00:00.000Z');
      selectMock.mockImplementationOnce(() => ({
        from: () => ({
          innerJoin: () => ({
            where: () => ({
              orderBy: () => ({
                limit: async () => [
                  {
                    entry: {
                      id: 'entry-1',
                      status: 'completed',
                      progress: 28,
                      score: 10,
                      review: 'Obra luminosa.',
                      updatedAt,
                    },
                    media: {
                      id: 'media-1',
                      externalId: '154587',
                      source: 'anilist',
                      type: 'anime',
                      title: 'Sousou no Frieren',
                      posterUrl: 'https://s4.anilist.co/frieren.jpg',
                      releaseYear: 2023,
                      totalEpisodes: 28,
                    },
                  },
                ],
              }),
            }),
          }),
        }),
      }));

      const highlights = await getUserProfileHighlights('user-uuid-1', 4);
      expect(highlights).toHaveLength(1);
      expect(highlights[0]?.score).toBe(10);
      expect(highlights[0]?.media.title).toBe('Sousou no Frieren');
    });
  });

  describe('getPublicUserProfile', () => {
    it('throws UserNotFoundError when username does not exist', async () => {
      selectMock.mockImplementationOnce(() => ({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      }));

      await expect(
        getPublicUserProfile('unknown_user', {
          sort: 'updated_at',
          order: 'desc',
          limit: 24,
        }),
      ).rejects.toBeInstanceOf(UserNotFoundError);

      expect(listUserEntriesMock).not.toHaveBeenCalled();
    });

    it('combines public profile, SQL stats, top highlights, and paginated entries', async () => {
      const createdAt = new Date('2026-02-01T10:00:00.000Z');
      const updatedAt = new Date('2026-03-10T10:00:00.000Z');
      let callIndex = 0;

      selectMock.mockImplementation(() => {
        callIndex += 1;
        if (callIndex === 1) {
          return {
            from: () => ({
              where: () => ({
                limit: async () => [
                  {
                    id: 'user-uuid-42',
                    name: 'Ana Silva',
                    username: 'anasilva',
                    avatarUrl: 'https://example.com/avatar.png',
                    bio: 'Sci-fi e animação japonesa.',
                    createdAt,
                  },
                ],
              }),
            }),
          };
        }
        if (callIndex === 2) {
          return {
            from: () => ({
              where: async () => [
                {
                  totalEntries: 1,
                  totalEpisodesWatched: 28,
                  ratedCount: 1,
                  scoreSum: 10,
                  averageScore: '10.00',
                },
              ],
            }),
          };
        }
        if (callIndex === 3) {
          return {
            from: () => ({
              where: () => ({
                groupBy: async () => [{ status: 'completed', count: 1 }],
              }),
            }),
          };
        }
        if (callIndex === 4) {
          return {
            from: () => ({
              innerJoin: () => ({
                where: () => ({
                  groupBy: async () => [{ type: 'anime', count: 1 }],
                }),
              }),
            }),
          };
        }
        if (callIndex === 5) {
          return {
            from: () => ({
              where: () => ({
                groupBy: () => ({
                  orderBy: async () => [{ score: 10, count: 1 }],
                }),
              }),
            }),
          };
        }
        return {
          from: () => ({
            innerJoin: () => ({
              where: () => ({
                orderBy: () => ({
                  limit: async () => [
                    {
                      entry: {
                        id: 'entry-42',
                        status: 'completed',
                        progress: 28,
                        score: 10,
                        review: 'Inesquecível.',
                        updatedAt,
                      },
                      media: {
                        id: 'media-42',
                        externalId: '154587',
                        source: 'anilist',
                        type: 'anime',
                        title: 'Sousou no Frieren',
                        posterUrl: null,
                        releaseYear: 2023,
                        totalEpisodes: 28,
                      },
                    },
                  ],
                }),
              }),
            }),
          }),
        };
      });

      listUserEntriesMock.mockResolvedValueOnce({
        items: [],
        nextCursor: null,
      });

      const response = await getPublicUserProfile('anasilva', {
        sort: 'updated_at',
        order: 'desc',
        limit: 24,
      });

      expect(response.profile.username).toBe('anasilva');
      expect(response.profile.bio).toBe('Sci-fi e animação japonesa.');
      expect(response.stats.averageScore).toBe(10);
      expect(response.stats.scoreSum).toBe(10);
      expect(response.highlights).toHaveLength(1);
      expect(response.highlights[0]?.media.title).toBe('Sousou no Frieren');
      expect(response.entries).toEqual({ items: [], nextCursor: null });
      expect(listUserEntriesMock).toHaveBeenCalledWith('user-uuid-42', {
        sort: 'updated_at',
        order: 'desc',
        limit: 24,
      });
    });
  });
});
