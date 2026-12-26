import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchMediaDetails } from '@/lib/media/media-details';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('fetchMediaDetails', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('TMDB_READ_ACCESS_TOKEN', 'test-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('maps a TMDB movie with cast, trailer, images and synopsis fallback', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        title: 'Duna',
        original_title: 'Dune',
        overview: '',
        release_date: '2021-09-15',
        runtime: 155,
        vote_average: 7.8,
        genres: [{ name: 'Ficção científica' }],
        credits: {
          cast: [{ name: 'Actor', character: 'Paul', profile_path: '/a.jpg' }],
          crew: [
            { name: 'Director Name', job: 'Director' },
            { name: 'Writer', job: 'Writer' },
          ],
        },
        videos: {
          results: [
            { site: 'YouTube', type: 'Teaser', key: 'teaser12345' },
            { site: 'YouTube', type: 'Trailer', key: 'trailer1234' },
          ],
        },
        images: { backdrops: [{ file_path: '/b.jpg' }] },
        translations: {
          translations: [
            { iso_639_1: 'en', data: { overview: 'English synopsis' } },
          ],
        },
      }),
    );

    const details = await fetchMediaDetails('movie', '438631', 'pt');

    expect(details).toMatchObject({
      title: 'Duna',
      originalTitle: 'Dune',
      releaseYear: 2021,
      runtimeMinutes: 155,
      overview: 'English synopsis',
      overviewLanguage: 'en',
      trailerYoutubeId: 'trailer1234',
      credits: ['Director Name'],
      cast: [
        {
          name: 'Actor',
          character: 'Paul',
          imageUrl: 'https://image.tmdb.org/t/p/w185/a.jpg',
        },
      ],
      images: ['https://image.tmdb.org/t/p/w780/b.jpg'],
    });
  });

  it('uses the median first-season runtime for TV episodes', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        name: 'Show',
        last_episode_to_air: { runtime: 80 },
        'season/1': {
          episodes: [{ runtime: 57 }, { runtime: 46 }, { runtime: 50 }],
        },
      }),
    );

    await expect(fetchMediaDetails('tv', '95396', 'en')).resolves.toMatchObject(
      { runtimeMinutes: 50 },
    );
  });

  it('maps AniList characters with their voice actors', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          Media: {
            title: { english: 'Frieren', romaji: 'Sousou no Frieren' },
            description: 'An <i>elf</i>.',
            episodes: 28,
            duration: 24,
            averageScore: 91,
            trailer: { site: 'youtube', id: 'qgQJGfh2Zk8' },
            characters: {
              edges: [
                {
                  node: { name: { full: 'Frieren' } },
                  voiceActors: [{ name: { full: 'Voice Name' } }],
                },
              ],
            },
          },
        },
      }),
    );

    const details = await fetchMediaDetails('anime', '154587', 'pt');

    expect(details).toMatchObject({
      score: 9.1,
      overview: 'An elf.',
      overviewLanguage: 'en',
      episodeCount: 28,
      trailerYoutubeId: 'qgQJGfh2Zk8',
      cast: [
        {
          name: 'Frieren',
          voiceActor: { name: 'Voice Name', imageUrl: null },
        },
      ],
    });
  });

  it('returns null for unknown or adult titles', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 404));
    await expect(fetchMediaDetails('movie', '1', 'pt')).resolves.toBeNull();

    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        data: { Media: { isAdult: true, title: { english: 'X' } } },
      }),
    );
    await expect(fetchMediaDetails('anime', '2', 'pt')).resolves.toBeNull();
  });

  it('throws when the provider fails', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500));
    await expect(fetchMediaDetails('tv', '1', 'en')).rejects.toThrow(
      'HTTP 500',
    );
  });
});
