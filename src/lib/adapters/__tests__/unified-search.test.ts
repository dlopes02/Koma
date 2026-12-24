import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  UpstreamSearchError,
  type AdapterCandidateItem,
  type MediaProviderAdapter,
} from '../types';
import { clearSearchCache, unifiedSearch } from '../unified-search';

function createMockAdapter(
  source: 'tmdb' | 'anilist',
  impl: MediaProviderAdapter['search'],
): MediaProviderAdapter {
  return {
    source,
    search: vi.fn(impl),
  };
}

function makeCandidate(
  overrides: Partial<AdapterCandidateItem['item']> &
    Pick<AdapterCandidateItem['item'], 'externalId' | 'source' | 'type' | 'title'>,
  meta?: { isJapaneseAnimation?: boolean; popularity?: number },
): AdapterCandidateItem {
  return {
    item: {
      originalTitle: null,
      posterUrl: null,
      releaseYear: null,
      totalEpisodes: overrides.type === 'movie' ? 1 : null,
      overview: null,
      ...overrides,
    },
    ...meta,
  };
}

describe('unifiedSearch', () => {
  beforeEach(() => {
    clearSearchCache();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    clearSearchCache();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('runs TMDB and AniList in parallel for type=all, deduplicates Japanese animation and matching title/year, and ranks results', async () => {
    const tmdb = createMockAdapter('tmdb', async () => [
      makeCandidate(
        {
          externalId: '209867',
          source: 'tmdb',
          type: 'tv',
          title: "Frieren: Beyond Journey's End",
          releaseYear: 2023,
        },
        { isJapaneseAnimation: true, popularity: 500 },
      ),
      makeCandidate(
        {
          externalId: '9999',
          source: 'tmdb',
          type: 'movie',
          title: 'Frieren - Special Documentary',
          originalTitle: 'Sousou no Frieren',
          releaseYear: 2023,
        },
        { isJapaneseAnimation: false, popularity: 400 },
      ),
      makeCandidate(
        {
          externalId: '500',
          source: 'tmdb',
          type: 'movie',
          title: 'Frieren',
          releaseYear: 2020,
        },
        { isJapaneseAnimation: false, popularity: 10 },
      ),
      makeCandidate(
        {
          externalId: '501',
          source: 'tmdb',
          type: 'tv',
          title: 'The Frieren Chronicles',
          releaseYear: 2022,
        },
        { isJapaneseAnimation: false, popularity: 999 },
      ),
    ]);

    const anilist = createMockAdapter('anilist', async () => [
      makeCandidate(
        {
          externalId: '154587',
          source: 'anilist',
          type: 'anime',
          title: "Frieren: Beyond Journey's End",
          originalTitle: 'Sousou no Frieren',
          releaseYear: 2023,
          totalEpisodes: 28,
        },
        { popularity: 310000 },
      ),
    ]);

    const response = await unifiedSearch(
      { q: 'Frieren', type: 'all', limit: 20 },
      { adapters: { tmdb, anilist } },
    );

    expect(tmdb.search).toHaveBeenCalledTimes(1);
    expect(anilist.search).toHaveBeenCalledTimes(1);
    expect(response.meta).toEqual({
      total: 3,
      sources: { tmdb: 'ok', anilist: 'ok' },
    });

    // Ranking: exact match ("Frieren") > prefix ("Frieren: Beyond...") > substring ("The Frieren Chronicles")
    expect(response.items.map((item) => `${item.source}:${item.externalId}`)).toEqual([
      'tmdb:500',
      'anilist:154587',
      'tmdb:501',
    ]);

    // Exposed items must not contain internal metadata
    for (const item of response.items) {
      expect('isJapaneseAnimation' in item).toBe(false);
      expect('popularity' in item).toBe(false);
    }
  });

  it('keeps TMDB Japanese animation items as fallback when AniList fails', async () => {
    const tmdb = createMockAdapter('tmdb', async () => [
      makeCandidate(
        {
          externalId: '209867',
          source: 'tmdb',
          type: 'tv',
          title: "Frieren: Beyond Journey's End",
          releaseYear: 2023,
        },
        { isJapaneseAnimation: true, popularity: 150 },
      ),
    ]);

    const anilist = createMockAdapter('anilist', async () => {
      throw new Error('AniList timeout');
    });

    const response = await unifiedSearch(
      { q: 'frieren', type: 'all', limit: 20 },
      { adapters: { tmdb, anilist } },
    );

    expect(response.meta).toEqual({
      total: 1,
      sources: { tmdb: 'ok', anilist: 'error' },
    });
    expect(response.items[0]?.externalId).toBe('209867');
  });

  it('marks unused providers as skipped according to type filter', async () => {
    const tmdb = createMockAdapter('tmdb', async () => [
      makeCandidate({
        externalId: '10',
        source: 'tmdb',
        type: 'movie',
        title: 'Dune',
      }),
    ]);
    const anilist = createMockAdapter('anilist', async () => [
      makeCandidate({
        externalId: '20',
        source: 'anilist',
        type: 'anime',
        title: 'Monster',
      }),
    ]);

    const movieResponse = await unifiedSearch(
      { q: 'dune', type: 'movie', limit: 10 },
      { adapters: { tmdb, anilist } },
    );
    expect(movieResponse.meta.sources).toEqual({ tmdb: 'ok', anilist: 'skipped' });
    expect(tmdb.search).toHaveBeenCalledTimes(1);
    expect(anilist.search).toHaveBeenCalledTimes(0);

    const animeResponse = await unifiedSearch(
      { q: 'monster', type: 'anime', limit: 10 },
      { adapters: { tmdb, anilist } },
    );
    expect(animeResponse.meta.sources).toEqual({ tmdb: 'skipped', anilist: 'ok' });
    expect(tmdb.search).toHaveBeenCalledTimes(1);
    expect(anilist.search).toHaveBeenCalledTimes(1);
  });

  it('throws UpstreamSearchError when all requested providers fail', async () => {
    const tmdb = createMockAdapter('tmdb', async () => {
      throw new Error('TMDB 500');
    });
    const anilist = createMockAdapter('anilist', async () => {
      throw new Error('AniList 503');
    });

    await expect(
      unifiedSearch(
        { q: 'frieren', type: 'all', limit: 10 },
        { adapters: { tmdb, anilist } },
      ),
    ).rejects.toBeInstanceOf(UpstreamSearchError);
  });

  it('caches healthy responses for 60s and never caches degraded responses', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    const tmdb = createMockAdapter('tmdb', async () => [
      makeCandidate({
        externalId: '1',
        source: 'tmdb',
        type: 'movie',
        title: 'Interstellar',
      }),
    ]);
    const anilist = createMockAdapter('anilist', async () => []);

    await unifiedSearch(
      { q: 'Interstellar', type: 'all', limit: 10 },
      { adapters: { tmdb, anilist } },
    );
    await unifiedSearch(
      { q: 'interstellar', type: 'all', limit: 10 },
      { adapters: { tmdb, anilist } },
    );
    expect(tmdb.search).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_001);

    await unifiedSearch(
      { q: 'Interstellar', type: 'all', limit: 10 },
      { adapters: { tmdb, anilist } },
    );
    expect(tmdb.search).toHaveBeenCalledTimes(2);

    // Degraded response must not be cached
    const failingAnilist = createMockAdapter('anilist', async () => {
      throw new Error('down');
    });

    await unifiedSearch(
      { q: 'matrix', type: 'all', limit: 10 },
      { adapters: { tmdb, anilist: failingAnilist } },
    );
    await unifiedSearch(
      { q: 'matrix', type: 'all', limit: 10 },
      { adapters: { tmdb, anilist: failingAnilist } },
    );

    expect(failingAnilist.search).toHaveBeenCalledTimes(2);
  });
});
