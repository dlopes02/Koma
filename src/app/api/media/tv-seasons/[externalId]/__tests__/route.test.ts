import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRateLimitStore } from '@/lib/security/rate-limit';
import type { TvSeasonsResponse } from '@/types/media';

vi.mock('@/lib/media/tv-seasons.service', () => ({
  getCachedTmdbTvSeasons: vi.fn(),
}));

import { getCachedTmdbTvSeasons } from '@/lib/media/tv-seasons.service';
import { GET } from '../route';

const getCachedTmdbTvSeasonsMock = vi.mocked(getCachedTmdbTvSeasons);

describe('GET /api/media/tv-seasons/[externalId]', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it.each([
    ['non-numeric text', 'breaking-bad'],
    ['path traversal attempt', '../1396'],
    ['query injection', '1396?api_key=abc'],
    ['excessive length', '1234567890123'],
    ['empty string', ''],
  ])('returns 400 VALIDATION_ERROR for invalid externalId (%s)', async (_label, externalId) => {
    const request = new NextRequest(
      `http://localhost:3000/api/media/tv-seasons/${encodeURIComponent(externalId)}`,
    );

    const response = await GET(request, {
      params: Promise.resolve({ externalId }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(getCachedTmdbTvSeasonsMock).not.toHaveBeenCalled();
  });

  it('returns 200 with long public Cache-Control on valid cached seasons', async () => {
    const payload: TvSeasonsResponse = {
      externalId: '5920',
      totalEpisodes: 151,
      seasons: [
        { seasonNumber: 1, name: 'Season 1', episodeCount: 23, airYear: 2008 },
        { seasonNumber: 2, name: 'Season 2', episodeCount: 23, airYear: 2009 },
      ],
    };

    getCachedTmdbTvSeasonsMock.mockResolvedValueOnce(payload);

    const request = new NextRequest(
      'http://localhost:3000/api/media/tv-seasons/5920',
    );
    const response = await GET(request, {
      params: Promise.resolve({ externalId: '5920' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(
      'public, s-maxage=86400, stale-while-revalidate=604800',
    );
    expect(await response.json()).toEqual(payload);
    expect(getCachedTmdbTvSeasonsMock).toHaveBeenCalledWith('5920');
  });

  it('degrades gracefully with 200, empty seasons, and Cache-Control: no-store when upstream returns null', async () => {
    getCachedTmdbTvSeasonsMock.mockResolvedValueOnce(null);

    const request = new NextRequest(
      'http://localhost:3000/api/media/tv-seasons/5920',
    );
    const response = await GET(request, {
      params: Promise.resolve({ externalId: '5920' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      externalId: '5920',
      totalEpisodes: null,
      seasons: [],
    });
  });

  it('degrades gracefully with 200 and Cache-Control: no-store when upstream throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getCachedTmdbTvSeasonsMock.mockRejectedValueOnce(new Error('Network down'));

    const request = new NextRequest(
      'http://localhost:3000/api/media/tv-seasons/5920',
    );
    const response = await GET(request, {
      params: Promise.resolve({ externalId: '5920' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      externalId: '5920',
      totalEpisodes: null,
      seasons: [],
    });
  });
});
