import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpstreamSearchError, type UnifiedSearchResponse } from '@/lib/adapters/types';
import { resetRateLimitStore } from '@/lib/security/rate-limit';

vi.mock('@/lib/adapters/unified-search', () => ({
  unifiedSearch: vi.fn(),
}));

import { unifiedSearch } from '@/lib/adapters/unified-search';
import { GET } from '../route';

const unifiedSearchMock = vi.mocked(unifiedSearch);

describe('GET /api/search', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('returns 200 with Cache-Control public header for valid requests', async () => {
    const mockPayload: UnifiedSearchResponse = {
      query: 'frieren',
      items: [
        {
          externalId: '154587',
          source: 'anilist',
          type: 'anime',
          title: "Frieren: Beyond Journey's End",
          originalTitle: 'Sousou no Frieren',
          posterUrl: 'https://s4.anilist.co/cover.jpg',
          releaseYear: 2023,
          totalEpisodes: 28,
          overview: 'An elf mage reflects on mortality.',
        },
      ],
      meta: {
        total: 1,
        sources: { tmdb: 'ok', anilist: 'ok' },
      },
    };

    unifiedSearchMock.mockResolvedValueOnce(mockPayload);

    const request = new NextRequest(
      'http://localhost:3000/api/search?q=frieren&type=all&limit=10',
    );
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(
      'public, s-maxage=60, stale-while-revalidate=120',
    );
    expect(await response.json()).toEqual(mockPayload);
    expect(unifiedSearchMock).toHaveBeenCalledWith(
      { q: 'frieren', type: 'all', limit: 10 },
      expect.objectContaining({ signal: request.signal }),
    );
  });

  it('returns 200 with Cache-Control: no-store when a provider is degraded', async () => {
    const degradedPayload: UnifiedSearchResponse = {
      query: 'frieren',
      items: [],
      meta: {
        total: 0,
        sources: { tmdb: 'ok', anilist: 'error' },
      },
    };

    unifiedSearchMock.mockResolvedValueOnce(degradedPayload);

    const request = new NextRequest('http://localhost:3000/api/search?q=frieren');
    const response = await GET(request);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual(degradedPayload);
  });

  it.each([
    ['missing q', 'http://localhost:3000/api/search'],
    ['short q', 'http://localhost:3000/api/search?q=a'],
    ['invalid type', 'http://localhost:3000/api/search?q=frieren&type=book'],
    ['limit below range', 'http://localhost:3000/api/search?q=frieren&limit=0'],
    ['limit above range', 'http://localhost:3000/api/search?q=frieren&limit=31'],
    ['float limit', 'http://localhost:3000/api/search?q=frieren&limit=12.5'],
    ['empty limit', 'http://localhost:3000/api/search?q=frieren&limit='],
  ])('returns 400 VALIDATION_ERROR for %s', async (_label, url) => {
    const request = new NextRequest(url);
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Parâmetros de pesquisa inválidos.');
    expect(body.error.details).toBeDefined();
    expect(unifiedSearchMock).not.toHaveBeenCalled();
  });

  it('returns 502 UPSTREAM_ERROR when UpstreamSearchError is thrown', async () => {
    unifiedSearchMock.mockRejectedValueOnce(
      new UpstreamSearchError('All providers failed'),
    );

    const request = new NextRequest('http://localhost:3000/api/search?q=frieren');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body).toEqual({
      error: {
        code: 'UPSTREAM_ERROR',
        message:
          'Não foi possível obter resultados dos serviços de pesquisa externos.',
      },
    });
  });

  it('returns 500 INTERNAL_ERROR without leaking unexpected error messages', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    unifiedSearchMock.mockRejectedValueOnce(new Error('sensitive internal detail'));

    const request = new NextRequest('http://localhost:3000/api/search?q=frieren');
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toContain('sensitive internal detail');
  });
});
