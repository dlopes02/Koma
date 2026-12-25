import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntryValidationError } from '@/lib/entries/entries.service';
import { UserNotFoundError } from '@/lib/users/profile.service';
import type { PublicProfileResponse } from '@/types/media';

vi.mock('@/db', () => ({
  db: {},
}));

vi.mock('@/lib/users/profile.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/users/profile.service')>();
  return {
    ...actual,
    getPublicUserProfile: vi.fn(),
  };
});

import { getPublicUserProfile } from '@/lib/users/profile.service';
import { GET } from '../route';

const getPublicUserProfileMock = vi.mocked(getPublicUserProfile);

const samplePublicProfile: PublicProfileResponse = {
  profile: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Koma Curator',
    username: 'koma_curator',
    avatarUrl: null,
    bio: 'Curador de filmes, séries e anime.',
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  stats: {
    totalEntries: 3,
    totalEpisodesWatched: 91,
    averageScore: 9,
    ratedCount: 2,
    scoreSum: 18,
    byStatus: {
      watching: 1,
      completed: 2,
      planned: 0,
      dropped: 0,
    },
    byType: {
      movie: 1,
      tv: 1,
      anime: 1,
    },
    scoreDistribution: [
      { score: 1, count: 0 },
      { score: 2, count: 0 },
      { score: 3, count: 0 },
      { score: 4, count: 0 },
      { score: 5, count: 0 },
      { score: 6, count: 0 },
      { score: 7, count: 0 },
      { score: 8, count: 1 },
      { score: 9, count: 0 },
      { score: 10, count: 1 },
    ],
  },
  highlights: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      status: 'completed',
      progress: 28,
      score: 10,
      review: 'Obra-prima.',
      updatedAt: '2026-03-01T12:00:00.000Z',
      media: {
        id: '44444444-4444-4444-8444-444444444444',
        externalId: '154587',
        source: 'anilist',
        type: 'anime',
        title: 'Sousou no Frieren',
        posterUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg',
        releaseYear: 2023,
        totalEpisodes: 28,
      },
    },
  ],
  entries: {
    items: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        status: 'completed',
        progress: 28,
        score: 10,
        review: 'Obra-prima.',
        updatedAt: '2026-03-01T12:00:00.000Z',
        media: {
          id: '44444444-4444-4444-8444-444444444444',
          externalId: '154587',
          source: 'anilist',
          type: 'anime',
          title: 'Sousou no Frieren',
          posterUrl: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg',
          releaseYear: 2023,
          totalEpisodes: 28,
        },
      },
    ],
    nextCursor: null,
  },
};

describe('GET /api/users/[username]', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('returns 400 VALIDATION_ERROR for invalid username parameter', async () => {
    const request = new NextRequest('http://localhost:3000/api/users/a!');
    const response = await GET(request, {
      params: Promise.resolve({ username: 'a!' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(getPublicUserProfileMock).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_ERROR for invalid query parameters', async () => {
    const request = new NextRequest(
      'http://localhost:3000/api/users/koma_curator?limit=999&cursor=not-a-uuid',
    );
    const response = await GET(request, {
      params: Promise.resolve({ username: 'koma_curator' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(getPublicUserProfileMock).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_ERROR when service throws EntryValidationError on unknown cursor', async () => {
    getPublicUserProfileMock.mockRejectedValueOnce(
      new EntryValidationError('Cursor de paginação inválido.', {
        cursor: ['O cursor fornecido não corresponde a nenhuma entrada.'],
      }),
    );

    const request = new NextRequest(
      'http://localhost:3000/api/users/koma_curator?cursor=66666666-6666-4666-8666-666666666666',
    );
    const response = await GET(request, {
      params: Promise.resolve({ username: 'koma_curator' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 NOT_FOUND when user does not exist', async () => {
    getPublicUserProfileMock.mockRejectedValueOnce(new UserNotFoundError());

    const request = new NextRequest(
      'http://localhost:3000/api/users/missing_user',
    );
    const response = await GET(request, {
      params: Promise.resolve({ username: 'missing_user' }),
    });
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('returns 200 OK with public Cache-Control header, profile, stats, entries and never leaks email', async () => {
    getPublicUserProfileMock.mockResolvedValueOnce(samplePublicProfile);

    const request = new NextRequest(
      'http://localhost:3000/api/users/koma_curator?status=completed&sort=score&order=desc&limit=12',
    );
    const response = await GET(request, {
      params: Promise.resolve({ username: 'koma_curator' }),
    });
    const rawText = await response.text();
    const body = JSON.parse(rawText) as PublicProfileResponse;

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(
      'public, s-maxage=30, stale-while-revalidate=60',
    );
    expect(body).toEqual(samplePublicProfile);
    expect(body.profile).not.toHaveProperty('email');
    expect(body.profile).not.toHaveProperty('emailVerified');
    expect(rawText).not.toContain('"email"');

    expect(getPublicUserProfileMock).toHaveBeenCalledWith('koma_curator', {
      status: 'completed',
      type: undefined,
      sort: 'score',
      order: 'desc',
      limit: 12,
      cursor: undefined,
    });
  });
});
