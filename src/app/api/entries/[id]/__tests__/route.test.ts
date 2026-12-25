import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession } from '@/lib/auth';
import { resetRateLimitStore } from '@/lib/security/rate-limit';
import {
  EntryNotFoundError,
  EntryValidationError,
} from '@/lib/entries/entries.service';
import type { UserEntryDTO } from '@/types/media';

vi.mock('@/db', () => ({
  db: {},
}));

vi.mock('@/lib/auth', () => ({
  getSessionFromHeaders: vi.fn(),
}));

vi.mock('@/lib/entries/entries.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/entries/entries.service')>();
  return {
    ...actual,
    updateUserEntry: vi.fn(),
    deleteUserEntry: vi.fn(),
  };
});

import { getSessionFromHeaders } from '@/lib/auth';
import {
  deleteUserEntry,
  updateUserEntry,
} from '@/lib/entries/entries.service';
import { DELETE, PATCH } from '../route';

const getSessionMock = vi.mocked(getSessionFromHeaders);
const updateUserEntryMock = vi.mocked(updateUserEntry);
const deleteUserEntryMock = vi.mocked(deleteUserEntry);

const validEntryId = '33333333-3333-4333-8333-333333333333';

const mockSession: AuthSession = {
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    username: 'koma_user',
    name: 'Koma User',
    email: 'user@koma.app',
    avatarUrl: null,
    bio: null,
  },
  session: {
    id: '22222222-2222-4222-8222-222222222222',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  },
};

const completedEntry: UserEntryDTO = {
  id: validEntryId,
  status: 'completed',
  progress: 28,
  score: 10,
  review: null,
  updatedAt: '2026-03-02T14:00:00.000Z',
  media: {
    id: '44444444-4444-4444-8444-444444444444',
    externalId: '154587',
    source: 'anilist',
    type: 'anime',
    title: "Frieren: Beyond Journey's End",
    posterUrl: 'https://s4.anilist.co/cover.jpg',
    releaseYear: 2023,
    totalEpisodes: 28,
  },
};

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe('/api/entries/[id] route handlers', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('PATCH /api/entries/[id]', () => {
    it('returns 401 UNAUTHORIZED when session is missing', async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ progress: 5 }),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 400 VALIDATION_ERROR for invalid UUID', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest(
        'http://localhost:3000/api/entries/not-a-uuid',
        {
          method: 'PATCH',
          body: JSON.stringify({ progress: 5 }),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext('not-a-uuid'));
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(updateUserEntryMock).not.toHaveBeenCalled();
    });

    it('returns 400 VALIDATION_ERROR for empty body', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({}),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(updateUserEntryMock).not.toHaveBeenCalled();
    });

    it('returns 400 VALIDATION_ERROR when progress exceeds totalEpisodes', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      updateUserEntryMock.mockRejectedValueOnce(
        new EntryValidationError(
          'O progresso não pode exceder o total de episódios da obra.',
          { progress: ['O progresso máximo para esta obra é 28.'] },
        ),
      );

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ progress: 29 }),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details).toEqual({
        progress: ['O progresso máximo para esta obra é 28.'],
      });
    });

    it('returns 404 NOT_FOUND on anti-IDOR miss', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      updateUserEntryMock.mockRejectedValueOnce(new EntryNotFoundError());

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ score: 8 }),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(404);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('returns 200 OK with updated entry (including auto-completed status)', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      updateUserEntryMock.mockResolvedValueOnce(completedEntry);

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ progress: 28 }),
          headers: { 'Content-Type': 'application/json' },
        },
      );
      const response = await PATCH(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(body).toEqual(completedEntry);
      expect(updateUserEntryMock).toHaveBeenCalledWith(
        mockSession.user.id,
        validEntryId,
        { progress: 28 },
      );
    });
  });

  describe('DELETE /api/entries/[id]', () => {
    it('returns 401 UNAUTHORIZED when session is missing', async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        { method: 'DELETE' },
      );
      const response = await DELETE(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 400 VALIDATION_ERROR for invalid UUID', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest(
        'http://localhost:3000/api/entries/bad-id',
        { method: 'DELETE' },
      );
      const response = await DELETE(request, makeContext('bad-id'));
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(deleteUserEntryMock).not.toHaveBeenCalled();
    });

    it('returns 404 NOT_FOUND when entry does not belong to user', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      deleteUserEntryMock.mockRejectedValueOnce(new EntryNotFoundError());

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        { method: 'DELETE' },
      );
      const response = await DELETE(request, makeContext(validEntryId));
      const body = await response.json();

      expect(response.status).toBe(404);
      expect(body.error.code).toBe('NOT_FOUND');
    });

    it('returns 204 No Content with empty body on successful delete', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      deleteUserEntryMock.mockResolvedValueOnce(undefined);

      const request = new NextRequest(
        `http://localhost:3000/api/entries/${validEntryId}`,
        { method: 'DELETE' },
      );
      const response = await DELETE(request, makeContext(validEntryId));

      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      expect(deleteUserEntryMock).toHaveBeenCalledWith(
        mockSession.user.id,
        validEntryId,
      );
    });
  });
});
