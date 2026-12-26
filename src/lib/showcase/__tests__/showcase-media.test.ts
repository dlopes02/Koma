import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchHeroShowcasePoolUncached,
  fetchShowcaseMediaUncached,
  heroPoolToUnifiedMediaItems,
  sanitizeShowcaseImageUrl,
  SHOWCASE_MEDIA_IDS,
  type HeroShowcaseItem,
} from '../showcase-media';
import { dictionaries } from '../../i18n/dictionaries';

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

describe('landing catalog pool', () => {
  it('holds 30 unique titles with artwork, 2 of each format per set of 6', () => {
    for (const locale of ['pt', 'en'] as const) {
      const cards = dictionaries[locale].landing.catalogSection.items;

      expect(cards).toHaveLength(30);
      expect(new Set(cards.map((card) => card.id)).size).toBe(30);
      expect([...SHOWCASE_MEDIA_IDS].sort()).toEqual(
        cards.map((card) => card.id).sort(),
      );

      for (let start = 0; start < cards.length; start += 6) {
        const formats = cards
          .slice(start, start + 6)
          .map((card) => card.formatKey)
          .sort();
        expect(formats).toEqual([
          'anime',
          'anime',
          'movie',
          'movie',
          'tv',
          'tv',
        ]);
      }
    }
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

  it('maps AniList and TMDB titles with posterUrl and backdropUrl', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-tmdb-bearer';

    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);

      if (url === 'https://graphql.anilist.co') {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          variables?: { ids?: number[] };
        };
        expect(body.variables?.ids).toEqual([
          1, 1535, 5114, 9253, 16498, 21507, 101348, 113415, 154587, 161645,
        ]);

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

    expect(fetchMock).toHaveBeenCalledTimes(21);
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

describe('fetchHeroShowcasePoolUncached', () => {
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

  it('interleaves Movies, TV and Anime while filtering missing artwork, adult items, TMDB Japanese anime duplicates, untrusted hosts and HTML tags', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-hero-bearer';

    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);

      if (url.startsWith('https://api.themoviedb.org/3/trending/movie/week')) {
        expect(url).toContain('language=en-US');
        expect(url).toContain('include_adult=false');
        const headers = new Headers(init?.headers);
        expect(headers.get('Authorization')).toBe('Bearer test-hero-bearer');

        return new Response(
          JSON.stringify({
            results: [
              {
                id: 693134,
                title: 'Dune: Part Two',
                adult: false,
                poster_path: '/dune2-poster.jpg',
                backdrop_path: '/dune2-backdrop.jpg',
                overview: 'Paul Atreides unites with the Fremen across Arrakis.',
                release_date: '2024-02-27',
                vote_average: 8.16,
              },
              {
                id: 999001,
                title: 'Adult Filtered Movie',
                adult: true,
                poster_path: '/adult-p.jpg',
                backdrop_path: '/adult-b.jpg',
                overview: 'Should be filtered out.',
                release_date: '2025-01-01',
                vote_average: 7.5,
              },
              {
                id: 999002,
                title: 'No Backdrop Movie',
                adult: false,
                poster_path: '/no-bd-p.jpg',
                backdrop_path: null,
                overview: 'Missing backdrop should be excluded.',
                release_date: '2025-01-01',
                vote_average: 7.9,
              },
              {
                id: 999003,
                title: 'Empty Overview Movie',
                adult: false,
                poster_path: '/empty-p.jpg',
                backdrop_path: '/empty-b.jpg',
                overview: '   ',
                release_date: '2025-01-01',
                vote_average: 7.4,
              },
              {
                id: 666277,
                title: 'Past Lives',
                adult: false,
                poster_path: '/past-lives-poster.jpg',
                backdrop_path: '/past-lives-backdrop.jpg',
                overview: 'Two deeply connected childhood friends reunite decades later.',
                release_date: '2023-06-02',
                vote_average: 0,
              },
            ],
          }),
          { status: 200 },
        );
      }

      if (url.startsWith('https://api.themoviedb.org/3/trending/tv/week')) {
        expect(url).toContain('language=en-US');
        expect(url).toContain('include_adult=false');

        return new Response(
          JSON.stringify({
            results: [
              {
                id: 95396,
                name: 'Severance',
                adult: false,
                poster_path: '/severance-poster.jpg',
                backdrop_path: '/severance-backdrop.jpg',
                overview: 'Memories surgically divided between work and personal life.',
                first_air_date: '2022-02-18',
                vote_average: 8.42,
                genre_ids: [18, 9648, 10765],
                original_language: 'en',
              },
              {
                id: 209867,
                name: 'Duplicate Japanese Anime On TMDB',
                adult: false,
                poster_path: '/jp-anime-p.jpg',
                backdrop_path: '/jp-anime-b.jpg',
                overview: 'Japanese animation on TMDB should be skipped.',
                first_air_date: '2023-09-29',
                vote_average: 8.9,
                genre_ids: [16, 10759],
                original_language: 'ja',
              },
              {
                id: 126308,
                name: 'Shogun',
                adult: false,
                poster_path: '/shogun-poster.jpg',
                backdrop_path: '/shogun-backdrop.jpg',
                overview: 'In feudal Japan, Lord Yoshii Toranaga fights for survival.',
                first_air_date: '2024-02-27',
                vote_average: 8.65,
                genre_ids: [18, 10768],
                original_language: 'ja',
              },
              {
                id: 999004,
                name: 'Missing Poster Series',
                adult: false,
                poster_path: null,
                backdrop_path: '/missing-p-bd.jpg',
                overview: 'No poster.',
                first_air_date: '2024-05-01',
                vote_average: 8.0,
                genre_ids: [18],
                original_language: 'en',
              },
            ],
          }),
          { status: 200 },
        );
      }

      if (url === 'https://graphql.anilist.co') {
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          query?: string;
        };
        expect(body.query).toContain('isAdult: false');
        expect(body.query).toContain('TRENDING_DESC');

        return new Response(
          JSON.stringify({
            data: {
              Page: {
                media: [
                  {
                    id: 154587,
                    title: {
                      english: "Frieren: Beyond Journey's End",
                      romaji: 'Sousou no Frieren',
                      native: '葬送のフリーレン',
                    },
                    coverImage: {
                      extraLarge: 'https://s4.anilist.co/frieren-xl.jpg',
                      large: 'https://s4.anilist.co/frieren-l.jpg',
                    },
                    bannerImage: 'https://s4.anilist.co/frieren-banner.jpg',
                    averageScore: 91,
                    seasonYear: 2023,
                    startDate: { year: 2023 },
                    episodes: 28,
                    description:
                      'An <i>elven mage</i> reflects on <b>memory &amp; time</b>.<br><br>A serene fantasy journey.',
                  },
                  {
                    id: 999010,
                    title: {
                      english: 'Untrusted Banner Anime',
                      romaji: 'Untrusted',
                      native: null,
                    },
                    coverImage: {
                      extraLarge: 'https://s4.anilist.co/untrusted-cover.jpg',
                      large: null,
                    },
                    bannerImage: 'https://evil.example.com/banner.jpg',
                    averageScore: 88,
                    seasonYear: 2025,
                    startDate: { year: 2025 },
                    episodes: 12,
                    description: 'Should be rejected by allowlist.',
                  },
                  {
                    id: 999011,
                    title: {
                      english: 'No Banner Anime',
                      romaji: null,
                      native: null,
                    },
                    coverImage: {
                      extraLarge: 'https://s4.anilist.co/nobanner-cover.jpg',
                      large: null,
                    },
                    bannerImage: null,
                    averageScore: 84,
                    seasonYear: 2025,
                    startDate: { year: 2025 },
                    episodes: 12,
                    description: 'Missing bannerImage should be excluded.',
                  },
                  {
                    id: 161645,
                    title: {
                      english: null,
                      romaji: 'Kusuriya no Hitorigoto',
                      native: '薬屋のひとりごと',
                    },
                    coverImage: {
                      extraLarge: null,
                      large: 'https://s4.anilist.co/apothecary-l.jpg',
                    },
                    bannerImage: 'https://s4.anilist.co/apothecary-banner.jpg',
                    averageScore: 0,
                    seasonYear: null,
                    startDate: { year: 2024 },
                    episodes: null,
                    description: 'Maomao solves imperial court mysteries with sharp wit.',
                  },
                ],
              },
            },
          }),
          { status: 200 },
        );
      }

      return new Response(null, { status: 404 });
    });

    const pool = await fetchHeroShowcasePoolUncached();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(pool.map((item) => item.id)).toEqual([
      'tmdb:movie:693134',
      'tmdb:tv:95396',
      'anilist:anime:154587',
      'tmdb:movie:666277',
      'tmdb:tv:126308',
      'anilist:anime:161645',
    ]);
    expect(pool.map((item) => item.formatKey)).toEqual([
      'movie',
      'tv',
      'anime',
      'movie',
      'tv',
      'anime',
    ]);

    expect(pool[0]).toEqual({
      id: 'tmdb:movie:693134',
      externalId: '693134',
      formatKey: 'movie',
      source: 'TMDB',
      title: 'Dune: Part Two',
      year: '2024',
      releaseYear: 2024,
      totalEpisodes: 1,
      score: '8.2',
      progress: '1 / 1',
      synopsis: 'Paul Atreides unites with the Fremen across Arrakis.',
      posterUrl: 'https://image.tmdb.org/t/p/w500/dune2-poster.jpg',
      backdropUrl: 'https://image.tmdb.org/t/p/w1280/dune2-backdrop.jpg',
    });

    expect(pool[2]).toEqual({
      id: 'anilist:anime:154587',
      externalId: '154587',
      formatKey: 'anime',
      source: 'AniList',
      title: "Frieren: Beyond Journey's End",
      year: '2023',
      releaseYear: 2023,
      totalEpisodes: 28,
      score: '9.1',
      progress: '28 ep.',
      synopsis: 'An elven mage reflects on memory & time. A serene fantasy journey.',
      posterUrl: 'https://s4.anilist.co/frieren-xl.jpg',
      backdropUrl: 'https://s4.anilist.co/frieren-banner.jpg',
    });

    expect(pool[3].score).toBe('8.5');
    expect(pool[4].progress).toBe('Top');
    expect(pool[5]).toMatchObject({
      title: 'Kusuriya no Hitorigoto',
      year: '2024',
      score: '8.5',
      progress: 'Top',
      posterUrl: 'https://s4.anilist.co/apothecary-l.jpg',
    });
  });

  it('degrades gracefully when TMDB credentials are missing or TMDB fails while returning AniList anime', async () => {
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
                  title: { english: 'Frieren' },
                  coverImage: {
                    extraLarge: 'https://s4.anilist.co/frieren-xl.jpg',
                  },
                  bannerImage: 'https://s4.anilist.co/frieren-banner.jpg',
                  averageScore: 93,
                  seasonYear: 2023,
                  episodes: 28,
                  description: 'A quiet journey after defeating the Demon King.',
                },
              ],
            },
          },
        }),
        { status: 200 },
      );
    });

    const withoutCredsPool = await fetchHeroShowcasePoolUncached();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(withoutCredsPool).toHaveLength(1);
    expect(withoutCredsPool[0].id).toBe('anilist:anime:154587');

    // Now simulate TMDB credentials present but endpoints failing/rejecting
    process.env.TMDB_API_KEY = 'test-key';
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/trending/movie/week')) {
        return new Response('Service unavailable', { status: 503 });
      }
      if (url.includes('/trending/tv/week')) {
        throw new Error('Network timeout');
      }
      return new Response(
        JSON.stringify({
          data: {
            Page: {
              media: [
                {
                  id: 161645,
                  title: { english: 'The Apothecary Diaries' },
                  coverImage: {
                    extraLarge: 'https://s4.anilist.co/apothecary-xl.jpg',
                  },
                  bannerImage: 'https://s4.anilist.co/apothecary-banner.jpg',
                  averageScore: 89,
                  seasonYear: 2024,
                  episodes: 24,
                  description: 'Court intrigue and apothecary deductions.',
                },
              ],
            },
          },
        }),
        { status: 200 },
      );
    });

    const failingTmdbPool = await fetchHeroShowcasePoolUncached();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(failingTmdbPool).toHaveLength(1);
    expect(failingTmdbPool[0].id).toBe('anilist:anime:161645');
  });

  it('caps the interleaved pool at 25 unique items and truncates long synopses cleanly', async () => {
    process.env.TMDB_READ_ACCESS_TOKEN = 'test-cap-bearer';
    const longOverview =
      'A sweeping cinematic chronicle spanning generations across distant star systems, intricate political alliances, ancient prophecies, and quiet personal sacrifices that reshape the fate of an entire civilization forever.';

    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/trending/movie/week')) {
        return new Response(
          JSON.stringify({
            results: Array.from({ length: 12 }, (_, idx) => ({
              id: 100 + idx,
              title: `Movie ${idx + 1}`,
              adult: false,
              poster_path: `/m-${idx}.jpg`,
              backdrop_path: `/mb-${idx}.jpg`,
              overview: idx === 0 ? longOverview : `Movie synopsis ${idx + 1}.`,
              release_date: '2025-03-01',
              vote_average: 8.1,
            })),
          }),
          { status: 200 },
        );
      }
      if (url.includes('/trending/tv/week')) {
        return new Response(
          JSON.stringify({
            results: Array.from({ length: 12 }, (_, idx) => ({
              id: 200 + idx,
              name: `Series ${idx + 1}`,
              adult: false,
              poster_path: `/t-${idx}.jpg`,
              backdrop_path: `/tb-${idx}.jpg`,
              overview: `Series synopsis ${idx + 1}.`,
              first_air_date: '2025-04-01',
              vote_average: 8.3,
              genre_ids: [18],
              original_language: 'en',
            })),
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          data: {
            Page: {
              media: Array.from({ length: 12 }, (_, idx) => ({
                id: 300 + idx,
                title: { english: `Anime ${idx + 1}` },
                coverImage: {
                  extraLarge: `https://s4.anilist.co/a-${idx}.jpg`,
                },
                bannerImage: `https://s4.anilist.co/ab-${idx}.jpg`,
                averageScore: 86,
                seasonYear: 2025,
                episodes: 12,
                description: `Anime synopsis ${idx + 1}.`,
              })),
            },
          },
        }),
        { status: 200 },
      );
    });

    const pool = await fetchHeroShowcasePoolUncached();

    expect(pool).toHaveLength(25);
    expect(new Set(pool.map((item) => item.id)).size).toBe(25);
    expect(pool[0].synopsis.length).toBeLessThanOrEqual(180);
    expect(pool[0].synopsis.endsWith('…')).toBe(true);

    // Every slice of 5 items includes all 3 formats
    for (let start = 0; start < 25; start += 5) {
      const sliceFormats = new Set(
        pool.slice(start, start + 5).map((item) => item.formatKey),
      );
      expect(sliceFormats).toEqual(new Set(['movie', 'tv', 'anime']));
    }
  });
});

describe('heroPoolToUnifiedMediaItems', () => {
  it('converts movie, tv, and anime HeroShowcaseItems to canonical UnifiedMediaItem contracts', () => {
    const samplePool: HeroShowcaseItem[] = [
      {
        id: 'tmdb:movie:693134',
        externalId: '693134',
        formatKey: 'movie',
        source: 'TMDB',
        title: 'Dune: Part Two',
        year: '2024',
        releaseYear: 2024,
        totalEpisodes: 1,
        score: '8.2',
        progress: '1 / 1',
        synopsis: 'Paul Atreides unites with the Fremen.',
        posterUrl: 'https://image.tmdb.org/t/p/w500/dune2.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/w1280/dune2-bd.jpg',
      },
      {
        id: 'tmdb:tv:95396',
        externalId: '95396',
        formatKey: 'tv',
        source: 'TMDB',
        title: 'Severance',
        year: '2022',
        releaseYear: 2022,
        totalEpisodes: null,
        score: '8.4',
        progress: 'Top',
        synopsis: 'Memories surgically divided between work and home.',
        posterUrl: 'https://image.tmdb.org/t/p/w500/severance.jpg',
        backdropUrl: 'https://image.tmdb.org/t/p/w1280/severance-bd.jpg',
      },
      {
        id: 'anilist:anime:154587',
        externalId: '154587',
        formatKey: 'anime',
        source: 'AniList',
        title: "Frieren: Beyond Journey's End",
        year: '2023',
        releaseYear: 2023,
        totalEpisodes: 28,
        score: '9.1',
        progress: '28 ep.',
        synopsis: '',
        posterUrl: 'https://s4.anilist.co/frieren.jpg',
        backdropUrl: 'https://s4.anilist.co/frieren-bd.jpg',
      },
    ];

    expect(heroPoolToUnifiedMediaItems(samplePool)).toEqual([
      {
        externalId: '693134',
        source: 'tmdb',
        type: 'movie',
        title: 'Dune: Part Two',
        originalTitle: null,
        posterUrl: 'https://image.tmdb.org/t/p/w500/dune2.jpg',
        releaseYear: 2024,
        totalEpisodes: 1,
        overview: 'Paul Atreides unites with the Fremen.',
      },
      {
        externalId: '95396',
        source: 'tmdb',
        type: 'tv',
        title: 'Severance',
        originalTitle: null,
        posterUrl: 'https://image.tmdb.org/t/p/w500/severance.jpg',
        releaseYear: 2022,
        totalEpisodes: null,
        overview: 'Memories surgically divided between work and home.',
      },
      {
        externalId: '154587',
        source: 'anilist',
        type: 'anime',
        title: "Frieren: Beyond Journey's End",
        originalTitle: null,
        posterUrl: 'https://s4.anilist.co/frieren.jpg',
        releaseYear: 2023,
        totalEpisodes: 28,
        overview: null,
      },
    ]);
  });
});
