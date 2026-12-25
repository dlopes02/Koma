import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession } from '@/lib/auth';
import { resetRateLimitStore } from '@/lib/security/rate-limit';
import {
  EntryConflictError,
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
    listUserEntries: vi.fn(),
    createUserEntry: vi.fn(),
  };
});

import { getSessionFromHeaders } from '@/lib/auth';
import {
  createUserEntry,
  listUserEntries,
} from '@/lib/entries/entries.service';
import { GET, POST } from '../route';

const getSessionMock = vi.mocked(getSessionFromHeaders);
const listUserEntriesMock = vi.mocked(listUserEntries);
const createUserEntryMock = vi.mocked(createUserEntry);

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

const sampleEntry: UserEntryDTO = {
  id: '33333333-3333-4333-8333-333333333333',
  status: 'watching',
  progress: 4,
  score: 9,
  review: 'Excelente.',
  updatedAt: '2026-03-01T12:00:00.000Z',
  media: {
    id: '44444444-4444-4444-8444-444444444444',
    externalId: '1396',
    source: 'tmdb',
    type: 'tv',
    title: 'Breaking Bad',
    posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
    releaseYear: 2008,
    totalEpisodes: 62,
  },
};

describe('/api/entries route handlers', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('GET /api/entries', () => {
    it('returns 401 UNAUTHORIZED when session is missing', async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const request = new NextRequest('http://localhost:3000/api/entries');
      const response = await GET(request);
      const body = await response.json();

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
      expect(listUserEntriesMock).not.toHaveBeenCalled();
    });

    it('returns 200 with filtered items, nextCursor, and Cache-Control: no-store', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      const nextCursor = '55555555-5555-4555-8555-555555555555';
      listUserEntriesMock.mockResolvedValueOnce({
        items: [sampleEntry],
        nextCursor,
      });

      const request = new NextRequest(
        'http://localhost:3000/api/entries?status=watching&type=tv&sort=score&order=desc&limit=10',
      );
      const response = await GET(request);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(body).toEqual({
        items: [sampleEntry],
        nextCursor,
      });
      expect(listUserEntriesMock).toHaveBeenCalledWith(mockSession.user.id, {
        status: 'watching',
        type: 'tv',
        sort: 'score',
        order: 'desc',
        limit: 10,
        cursor: undefined,
      });
    });

    it('returns 400 VALIDATION_ERROR for invalid query parameters', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest(
        'http://localhost:3000/api/entries?limit=500&cursor=invalid',
      );
      const response = await GET(request);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(body.error.details).toBeDefined();
      expect(listUserEntriesMock).not.toHaveBeenCalled();
    });

    it('returns 400 VALIDATION_ERROR when service rejects unknown cursor', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      listUserEntriesMock.mockRejectedValueOnce(
        new EntryValidationError('Cursor de paginação inválido.', {
          cursor: ['O cursor fornecido não corresponde a nenhuma entrada.'],
        }),
      );

      const request = new NextRequest(
        'http://localhost:3000/api/entries?cursor=66666666-6666-4666-8666-666666666666',
      );
      const response = await GET(request);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/entries', () => {
    it('returns 401 UNAUTHORIZED when session is missing', async () => {
      getSessionMock.mockResolvedValueOnce(null);

      const request = new NextRequest('http://localhost:3000/api/entries', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json' },
      });
      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 400 VALIDATION_ERROR for malformed JSON', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest('http://localhost:3000/api/entries', {
        method: 'POST',
        body: '{invalid-json',
        headers: { 'Content-Type': 'application/json' },
      });
      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR for invalid entry payload', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);

      const request = new NextRequest('http://localhost:3000/api/entries', {
        method: 'POST',
        body: JSON.stringify({
          media: {
            externalId: '',
            source: 'tmdb',
            type: 'tv',
            title: '',
          },
          score: 99,
        }),
        headers: { 'Content-Type': 'application/json' },
      });
      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(400);
      expect(body.error.code).toBe('VALIDATION_ERROR');
      expect(createUserEntryMock).not.toHaveBeenCalled();
    });

    it('returns 201 Created with hydrated TMDB TV totalEpisodes', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      createUserEntryMock.mockResolvedValueOnce(sampleEntry);

      const request = new NextRequest('http://localhost:3000/api/entries', {
        method: 'POST',
        body: JSON.stringify({
          media: {
            externalId: '1396',
            source: 'tmdb',
            type: 'tv',
            title: 'Breaking Bad',
            posterUrl: 'https://image.tmdb.org/t/p/w500/bb.jpg',
            releaseYear: 2008,
            totalEpisodes: null,
          },
          status: 'watching',
          progress: 4,
          score: 9,
          review: 'Excelente.',
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(201);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(body).toEqual(sampleEntry);
      expect(createUserEntryMock).toHaveBeenCalledWith(
        mockSession.user.id,
        expect.objectContaining({
          media: expect.objectContaining({
            externalId: '1396',
            source: 'tmdb',
            type: 'tv',
            totalEpisodes: null,
          }),
        }),
        expect.objectContaining({ signal: request.signal }),
      );
    });

    it('returns 409 CONFLICT when entry already exists in user library', async () => {
      getSessionMock.mockResolvedValueOnce(mockSession);
      createUserEntryMock.mockRejectedValueOnce(
        new EntryConflictError('Esta obra já existe na tua biblioteca.'),
      );

      const request = new NextRequest('http://localhost:3000/api/entries', {
        method: 'POST',
        body: JSON.stringify({
          media: {
            externalId: '1396',
            source: 'tmdb',
            type: 'tv',
            title: 'Breaking Bad',
          },
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const body = await response.json();

      expect(response.status).toBe(409);
      expect(body).toEqual({
        error: {
          code: 'CONFLICT',
          message: 'Esta obra já existe na tua biblioteca.',
        },
      });
    });
  });
});
