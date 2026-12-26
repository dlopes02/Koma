import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TmdbAdapter } from '../tmdb.adapter';

describe('TmdbAdapter', () => {
  const originalEnv = { ...process.env };
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.TMDB_READ_ACCESS_TOKEN;
    delete process.env.TMDB_API_KEY;
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns empty array without network calls when type is anime', async () => {
    const adapter = new TmdbAdapter();
    const result = await adapter.search({
      query: 'frieren',
      type: 'anime',
      limit: 10,
    });

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('normalizes movie and tv results from /search/multi, filters out person, and flags Japanese animation', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 27205,
              media_type: 'movie',
              title: 'Inception',
              original_title: 'inception',
              poster_path: '/inception.jpg',
              release_date: '2010-07-15',
              overview: '  Dream heist thriller.  ',
              genre_ids: [28, 878],
              original_language: 'en',
              popularity: 95.4,
            },
            {
              id: 209867,
              media_type: 'tv',
              name: "Frieren: Beyond Journey's End",
              original_name: '葬送のフリーレン',
              poster_path: '/frieren.jpg',
              first_air_date: '2023-09-29',
              overview: 'An elf mage reflects on mortality.',
              genre_ids: [16, 10759],
              original_language: 'ja',
              popularity: 120.2,
            },
            {
              id: 999,
              media_type: 'person',
              name: 'Christopher Nolan',
              popularity: 50,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const adapter = new TmdbAdapter();
    const results = await adapter.search({
      query: 'inception',
      type: 'all',
      limit: 20,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(String(requestUrl)).toContain('https://api.themoviedb.org/3/search/multi');
    expect(String(requestUrl)).not.toContain('api_key=');
    expect(requestInit?.headers).toEqual({
      Accept: 'application/json',
      Authorization: 'Bearer test-bearer-token',
    });

    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      item: {
        externalId: '27205',
        source: 'tmdb',
        type: 'movie',
        title: 'Inception',
        originalTitle: null,
        posterUrl: 'https://image.tmdb.org/t/p/w500/inception.jpg',
        releaseYear: 2010,
        totalEpisodes: 1,
        overview: 'Dream heist thriller.',
      },
      isJapaneseAnimation: false,
      popularity: 95.4,
    });

    expect(results[1]).toEqual({
      item: {
        externalId: '209867',
        source: 'tmdb',
        type: 'tv',
        title: "Frieren: Beyond Journey's End",
        originalTitle: '葬送のフリーレン',
        posterUrl: 'https://image.tmdb.org/t/p/w500/frieren.jpg',
        releaseYear: 2023,
        totalEpisodes: null,
        overview: 'An elf mage reflects on mortality.',
      },
      isJapaneseAnimation: true,
      popularity: 120.2,
    });
  });

  it('falls back to TMDB_API_KEY query parameter when bearer token is not set', async () => {
    process.env.TMDB_API_KEY = 'fallback-api-key';

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 1396,
              name: 'Breaking Bad',
              original_name: 'Breaking Bad',
              poster_path: null,
              first_air_date: '2008-01-20',
              overview: '',
              genre_ids: [18],
              original_language: 'en',
              popularity: 200,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const adapter = new TmdbAdapter();
    const results = await adapter.search({
      query: 'breaking bad',
      type: 'tv',
      limit: 5,
    });

    const [requestUrl, requestInit] = fetchMock.mock.calls[0] ?? [];
    expect(String(requestUrl)).toContain('https://api.themoviedb.org/3/search/tv');
    expect(String(requestUrl)).toContain('api_key=fallback-api-key');
    expect(requestInit?.headers).toEqual({
      Accept: 'application/json',
    });
    expect(results[0]?.item.type).toBe('tv');
    expect(results[0]?.item.posterUrl).toBeNull();
    expect(results[0]?.item.overview).toBeNull();
  });

  it('throws an error when credentials are missing', async () => {
    const adapter = new TmdbAdapter();
    await expect(
      adapter.search({ query: 'dune', type: 'movie', limit: 10 }),
    ).rejects.toThrow(/credentials/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws an error on non-OK HTTP responses', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';
    fetchMock.mockResolvedValue(new Response('Unauthorized', { status: 401 }));

    const adapter = new TmdbAdapter();
    await expect(
      adapter.search({ query: 'dune', type: 'movie', limit: 10 }),
    ).rejects.toThrow(/HTTP 401/);
  });

  describe('getTvTotalEpisodes', () => {
    it('returns number_of_episodes when TMDB responds with a positive integer', async () => {
      process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1396, number_of_episodes: 62 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const adapter = new TmdbAdapter();
      const total = await adapter.getTvTotalEpisodes('1396');

      expect(total).toBe(62);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [requestUrl, requestInit] = fetchMock.mock.calls[0] ?? [];
      expect(String(requestUrl)).toBe('https://api.themoviedb.org/3/tv/1396');
      expect(requestInit?.headers).toEqual({
        Accept: 'application/json',
        Authorization: 'Bearer test-bearer-token',
      });
    });

    it('uses TMDB_API_KEY fallback when bearer token is absent', async () => {
      process.env.TMDB_API_KEY = 'secret-key-123';
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 1399, number_of_episodes: 73 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const adapter = new TmdbAdapter();
      const total = await adapter.getTvTotalEpisodes('1399');

      expect(total).toBe(73);
      const [requestUrl] = fetchMock.mock.calls[0] ?? [];
      expect(String(requestUrl)).toBe(
        'https://api.themoviedb.org/3/tv/1399?api_key=secret-key-123',
      );
    });

    it.each([
      ['null', { number_of_episodes: null }],
      ['zero', { number_of_episodes: 0 }],
      ['negative', { number_of_episodes: -5 }],
      ['missing', {}],
    ])(
      'returns null when number_of_episodes is %s',
      async (_label, payload) => {
        process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';
        fetchMock.mockResolvedValueOnce(
          new Response(JSON.stringify(payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );

        const adapter = new TmdbAdapter();
        const total = await adapter.getTvTotalEpisodes('1396');

        expect(total).toBeNull();
      },
    );

    it('returns null and logs safely on HTTP failure without exposing credentials', async () => {
      process.env.TMDB_API_KEY = 'super-secret-api-key';
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      fetchMock.mockResolvedValueOnce(
        new Response('Not Found', { status: 404 }),
      );

      const adapter = new TmdbAdapter();
      const total = await adapter.getTvTotalEpisodes('999999');

      expect(total).toBeNull();
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy.mock.calls[0]?.join(' ')).not.toContain(
        'super-secret-api-key',
      );
    });

    it('returns null without network call when credentials are missing', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const adapter = new TmdbAdapter();
      const total = await adapter.getTvTotalEpisodes('1396');

      expect(total).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it('returns null on timeout or network error', async () => {
      process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      fetchMock.mockRejectedValueOnce(new DOMException('Aborted', 'TimeoutError'));

      const adapter = new TmdbAdapter();
      const total = await adapter.getTvTotalEpisodes('1396');

      expect(total).toBeNull();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('getTvSeasons', () => {
    it('filters out Season 0 specials and empty seasons, sorts ascending, and extracts airYear', async () => {
      process.env.TMDB_READ_ACCESS_TOKEN = 'test-bearer-token';
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 5920,
            number_of_episodes: 151,
            seasons: [
              {
                season_number: 2,
                name: 'Season 2',
                episode_count: 23,
                air_date: '2009-09-24',
              },
              {
                season_number: 0,
                name: 'Specials',
                episode_count: 6,
                air_date: '2008-09-01',
              },
              {
                season_number: 3,
                name: 'Upcoming',
                episode_count: 0,
                air_date: null,
              },
              {
                season_number: 1,
                name: '  Season 1  ',
                episode_count: 23,
                air_date: '2008-09-23',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const adapter = new TmdbAdapter();
      const result = await adapter.getTvSeasons('5920');

      expect(result).toEqual({
        externalId: '5920',
        totalEpisodes: 151,
        seasons: [
          {
            seasonNumber: 1,
            name: 'Season 1',
            episodeCount: 23,
            airYear: 2008,
          },
          {
            seasonNumber: 2,
            name: 'Season 2',
            episodeCount: 23,
            airYear: 2009,
          },
        ],
      });

      const [requestUrl, requestInit] = fetchMock.mock.calls[0] ?? [];
      expect(String(requestUrl)).toBe('https://api.themoviedb.org/3/tv/5920');
      expect(requestInit?.headers).toEqual({
        Accept: 'application/json',
        Authorization: 'Bearer test-bearer-token',
      });
    });

    it('returns null on HTTP failure without leaking credentials', async () => {
      process.env.TMDB_API_KEY = 'super-secret-tv-key';
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      fetchMock.mockResolvedValueOnce(
        new Response('Server Error', { status: 500 }),
      );

      const adapter = new TmdbAdapter();
      const result = await adapter.getTvSeasons('5920');

      expect(result).toBeNull();
      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy.mock.calls[0]?.join(' ')).not.toContain(
        'super-secret-tv-key',
      );
    });

    it('returns null without network calls when credentials are missing', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const adapter = new TmdbAdapter();
      const result = await adapter.getTvSeasons('5920');

      expect(result).toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });
  });
});
