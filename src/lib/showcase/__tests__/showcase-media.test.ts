import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchShowcaseMediaUncached,
  sanitizeShowcaseImageUrl,
} from '../showcase-media';

describe('sanitizeShowcaseImageUrl', () => {
  it('accepts https URLs from allowed TMDB and AniList image hosts', () => {
    expect(
      sanitizeShowcaseImageUrl('https://image.tmdb.org/t/p/w500/dune2.jpg'),
    ).toBe('https://image.tmdb.org/t/p/w500/dune2.jpg');

    expect(
      sanitizeShowcaseImageUrl(
        '  https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg  ',
      ),
    ).toBe(
      'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg',
    );
  });

  it('rejects non-https, disallowed hostnames, credentials, invalid URLs, and empty values', () => {
    expect(
      sanitizeShowcaseImageUrl('http://image.tmdb.org/t/p/w500/dune2.jpg'),
    ).toBeNull();
    expect(
      sanitizeShowcaseImageUrl('http://s4.anilist.co/cover.jpg'),
    ).toBeNull();
    expect(
      sanitizeShowcaseImageUrl('https://cdn.example.com/poster.jpg'),
    ).toBeNull();
    expect(
      sanitizeShowcaseImageUrl('https://image.tmdb.org.evil.com/poster.jpg'),
    ).toBeNull();
    expect(
      sanitizeShowcaseImageUrl('https://s3.anilist.co/cover.jpg'),
    ).toBeNull();
    expect(
      sanitizeShowcaseImageUrl('https://user:pass@image.tmdb.org/poster.jpg'),
    ).toBeNull();
    expect(sanitizeShowcaseImageUrl('not-a-valid-url')).toBeNull();
    expect(sanitizeShowcaseImageUrl('   ')).toBeNull();
    expect(sanitizeShowcaseImageUrl(null)).toBeNull();
    expect(sanitizeShowcaseImageUrl(undefined)).toBeNull();
  });
});

describe('fetchShowcaseMediaUncached', () => {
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

  it('maps all 6 AniList and TMDB titles with posterUrl and backdropUrl', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-tmdb-bearer';

    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);

      if (url === 'https://graphql.anilist.co') {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          variables?: { ids?: number[] };
        };
        expect(body.variables?.ids).toEqual([154587, 161645]);

        return new Response(
          JSON.stringify({
            data: {
              Page: {
                media: [
                  {
                    id: 154587,
                    coverImage: {
                      extraLarge:
                        'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587.jpg',
                      large:
                        'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx154587.jpg',
                    },
                    bannerImage:
                      'https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587.jpg',
                  },
                  {
                    id: 161645,
                    coverImage: {
                      extraLarge: null,
                      large:
                        'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx161645.jpg',
                    },
                    bannerImage:
                      'https://s4.anilist.co/file/anilistcdn/media/anime/banner/161645.jpg',
                  },
                ],
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      const headers = new Headers(init?.headers);
      expect(headers.get('Authorization')).toBe('Bearer test-tmdb-bearer');

      if (url === 'https://api.themoviedb.org/3/movie/693134') {
        return new Response(
          JSON.stringify({
            poster_path: '/dune-part-two.jpg',
            backdrop_path: '/dune-part-two-backdrop.jpg',
          }),
          { status: 200 },
        );
      }

      if (url === 'https://api.themoviedb.org/3/movie/666277') {
        return new Response(
          JSON.stringify({
            poster_path: '/past-lives.jpg',
            backdrop_path: '/past-lives-backdrop.jpg',
          }),
          { status: 200 },
        );
      }

      if (url === 'https://api.themoviedb.org/3/tv/95396') {
        return new Response(
          JSON.stringify({
            poster_path: '/severance.jpg',
            backdrop_path: '/severance-backdrop.jpg',
          }),
          { status: 200 },
        );
      }

      if (url === 'https://api.themoviedb.org/3/tv/126308') {
        return new Response(
          JSON.stringify({
            poster_path: '/shogun.jpg',
            backdrop_path: '/shogun-backdrop.jpg',
          }),
          { status: 200 },
        );
      }

      return new Response(null, { status: 404 });
    });

    const result = await fetchShowcaseMediaUncached();

    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(result).toEqual({
      frieren: {
        posterUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx154587.jpg',
        backdropUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/banner/154587.jpg',
      },
      apothecary: {
        posterUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx161645.jpg',
        backdropUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/banner/161645.jpg',
      },
      'dune-2': {
        posterUrl: 'https://image.tmdb.org/t/p/w500/dune-part-two.jpg',
        backdropUrl:
          'https://image.tmdb.org/t/p/w1280/dune-part-two-backdrop.jpg',
      },
      'past-lives': {
        posterUrl: 'https://image.tmdb.org/t/p/w500/past-lives.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/w1280/past-lives-backdrop.jpg',
      },
      severance: {
        posterUrl: 'https://image.tmdb.org/t/p/w500/severance.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/w1280/severance-backdrop.jpg',
      },
      shogun: {
        posterUrl: 'https://image.tmdb.org/t/p/w500/shogun.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/w1280/shogun-backdrop.jpg',
      },
    });
  });

  it('degrades gracefully when TMDB credentials are missing while still returning AniList items', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      expect(url).toBe('https://graphql.anilist.co');

      return new Response(
        JSON.stringify({
          data: {
            Page: {
              media: [
                {
                  id: 154587,
                  coverImage: {
                    extraLarge: 'https://s4.anilist.co/frieren-xl.jpg',
                    large: 'https://s4.anilist.co/frieren-l.jpg',
                  },
                  bannerImage: 'https://untrusted.example.com/banner.jpg',
                },
                {
                  id: 161645,
                  coverImage: {
                    extraLarge: 'https://s4.anilist.co/apothecary-xl.jpg',
                    large: null,
                  },
                  bannerImage: null,
                },
              ],
            },
          },
        }),
        { status: 200 },
      );
    });

    const result = await fetchShowcaseMediaUncached();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      frieren: {
        posterUrl: 'https://s4.anilist.co/frieren-xl.jpg',
        backdropUrl: null,
      },
      apothecary: {
        posterUrl: 'https://s4.anilist.co/apothecary-xl.jpg',
        backdropUrl: null,
      },
    });
  });

  it('degrades gracefully when TMDB requests fail or reject without throwing', async () => {
    process.env.TMDB_API_KEY = 'test-v3-api-key';

    fetchMock.mockImplementation(async (input) => {
      const url = String(input);

      if (url === 'https://graphql.anilist.co') {
        return new Response(
          JSON.stringify({
            data: {
              Page: {
                media: [
                  {
                    id: 154587,
                    coverImage: {
                      extraLarge: 'https://s4.anilist.co/frieren-xl.jpg',
                    },
                    bannerImage: 'https://s4.anilist.co/frieren-banner.jpg',
                  },
                ],
              },
            },
          }),
          { status: 200 },
        );
      }

      if (url.includes('/movie/693134') && url.includes('api_key=test-v3-api-key')) {
        return new Response(
          JSON.stringify({
            poster_path: '/dune-2-v3.jpg',
            backdrop_path: null,
          }),
          { status: 200 },
        );
      }

      if (url.includes('/tv/95396')) {
        throw new Error('Request timed out');
      }

      return new Response('Upstream error', { status: 503 });
    });

    const result = await fetchShowcaseMediaUncached();

    expect(result).toEqual({
      frieren: {
        posterUrl: 'https://s4.anilist.co/frieren-xl.jpg',
        backdropUrl: 'https://s4.anilist.co/frieren-banner.jpg',
      },
      'dune-2': {
        posterUrl: 'https://image.tmdb.org/t/p/w500/dune-2-v3.jpg',
        backdropUrl: null,
      },
    });
  });
});
