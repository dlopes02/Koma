import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AniListAdapter, sanitizeDescription } from '../anilist.adapter';

describe('sanitizeDescription', () => {
  it('strips residual HTML tags, decodes entities, and normalizes whitespace', () => {
    const raw =
      '  <b>Frieren</b> &amp; friends<br><br/>travel through &quot;Northern&quot; lands &#039;forever&#039;.&nbsp;<i>Peace</i> &lt;3&gt;  ';
    expect(sanitizeDescription(raw)).toBe(
      'Frieren & friends\n\ntravel through "Northern" lands \'forever\'. Peace <3>',
    );
  });

  it('returns null for empty or HTML-only descriptions', () => {
    expect(sanitizeDescription(null)).toBeNull();
    expect(sanitizeDescription('   <br><i></i>  ')).toBeNull();
  });
});

describe('AniListAdapter', () => {
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('skips network calls when type is movie or tv', async () => {
    const adapter = new AniListAdapter();

    await expect(
      adapter.search({ query: 'dune', type: 'movie', limit: 10 }),
    ).resolves.toEqual([]);
    await expect(
      adapter.search({ query: 'severance', type: 'tv', limit: 10 }),
    ).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('normalizes title priority, originalTitle, coverImage, releaseYear, episodes, and overview', async () => {
    fetchMock.mockResolvedValue(
      new Response(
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
                    large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg',
                    extraLarge:
                      'https://s4.anilist.co/file/anilistcdn/media/anime/cover/extra/frieren.jpg',
                  },
                  seasonYear: 2023,
                  startDate: { year: 2023 },
                  episodes: 28,
                  popularity: 310000,
                  description: 'After a ten-year quest,<br><i>Frieren</i> begins anew.',
                },
                {
                  id: 21,
                  title: {
                    english: null,
                    romaji: 'ONE PIECE',
                    native: 'ONE PIECE',
                  },
                  coverImage: {
                    large: null,
                    extraLarge:
                      'https://s4.anilist.co/file/anilistcdn/media/anime/cover/extra/onepiece.jpg',
                  },
                  seasonYear: null,
                  startDate: { year: 1999 },
                  episodes: 0,
                  popularity: 500000,
                  description: 'Gol D. Roger &amp; the Grand Line.',
                },
                {
                  id: 300,
                  title: {
                    english: null,
                    romaji: null,
                    native: '進撃の巨人',
                  },
                  coverImage: null,
                  seasonYear: null,
                  startDate: null,
                  episodes: null,
                  popularity: 100,
                  description: null,
                },
              ],
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const adapter = new AniListAdapter();
    const results = await adapter.search({
      query: 'frieren',
      type: 'anime',
      limit: 10,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(3);

    expect(results[0]).toEqual({
      item: {
        externalId: '154587',
        source: 'anilist',
        type: 'anime',
        title: "Frieren: Beyond Journey's End",
        originalTitle: 'Sousou no Frieren',
        posterUrl:
          'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/frieren.jpg',
        releaseYear: 2023,
        totalEpisodes: 28,
        overview: 'After a ten-year quest,\nFrieren begins anew.',
      },
      popularity: 310000,
    });

    expect(results[1]?.item).toEqual({
      externalId: '21',
      source: 'anilist',
      type: 'anime',
      title: 'ONE PIECE',
      originalTitle: null,
      posterUrl:
        'https://s4.anilist.co/file/anilistcdn/media/anime/cover/extra/onepiece.jpg',
      releaseYear: 1999,
      totalEpisodes: null,
      overview: 'Gol D. Roger & the Grand Line.',
    });

    expect(results[2]?.item).toEqual({
      externalId: '300',
      source: 'anilist',
      type: 'anime',
      title: '進撃の巨人',
      originalTitle: null,
      posterUrl: null,
      releaseYear: null,
      totalEpisodes: null,
      overview: null,
    });
  });

  it('throws when AniList returns GraphQL errors', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          data: null,
          errors: [{ message: 'Rate limit exceeded' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const adapter = new AniListAdapter();
    await expect(
      adapter.search({ query: 'frieren', type: 'anime', limit: 10 }),
    ).rejects.toThrow(/Rate limit exceeded/);
  });

  it('throws on non-OK HTTP response', async () => {
    fetchMock.mockResolvedValue(new Response('Server Error', { status: 503 }));

    const adapter = new AniListAdapter();
    await expect(
      adapter.search({ query: 'frieren', type: 'anime', limit: 10 }),
    ).rejects.toThrow(/HTTP 503/);
  });
});
