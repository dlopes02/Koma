import { cacheLife } from 'next/cache';
import { z } from 'zod';
import { sanitizeDescription } from '@/lib/adapters/anilist.adapter';
import type { UnifiedMediaItem } from '@/types/media';

export type ShowcaseMediaId =
  | 'frieren'
  | 'dune-2'
  | 'severance'
  | 'past-lives'
  | 'shogun'
  | 'apothecary'
  | 'fma-brotherhood'
  | 'steins-gate'
  | 'attack-on-titan'
  | 'vinland-saga'
  | 'cowboy-bebop'
  | 'death-note'
  | 'jujutsu-kaisen'
  | 'mob-psycho'
  | 'oppenheimer'
  | 'parasite'
  | 'poor-things'
  | 'everything-everywhere'
  | 'spider-verse'
  | 'anatomy-of-a-fall'
  | 'perfect-days'
  | 'the-batman'
  | 'the-bear'
  | 'succession'
  | 'andor'
  | 'arcane'
  | 'the-last-of-us'
  | 'dark'
  | 'better-call-saul'
  | 'chernobyl';

export interface ShowcaseMediaArtwork {
  posterUrl: string | null;
  backdropUrl: string | null;
}

export type ShowcaseMediaMap = Partial<
  Record<ShowcaseMediaId, ShowcaseMediaArtwork>
>;

export interface HeroShowcaseItem {
  id: string;
  externalId: string;
  formatKey: 'movie' | 'tv' | 'anime';
  source: 'TMDB' | 'AniList';
  title: string;
  year: string;
  releaseYear: number | null;
  totalEpisodes: number | null;
  score: string;
  progress: string;
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
}

const HERO_POOL_MAX_PER_SOURCE = 10;
const HERO_POOL_MAX_ITEMS = 25;
const TRENDING_POOL_MAX_ITEMS = 30;
const HERO_SYNOPSIS_MAX_LENGTH = 180;

const ANILIST_HERO_TRENDING_QUERY = `
query HeroTrendingAnime {
  Page(page: 1, perPage: 25) {
    media(type: ANIME, sort: [TRENDING_DESC, POPULARITY_DESC], isAdult: false) {
      id
      title {
        english
        romaji
        native
      }
      coverImage {
        extraLarge
        large
      }
      bannerImage
      averageScore
      seasonYear
      startDate {
        year
      }
      episodes
      description(asHtml: false)
    }
  }
}
`.trim();

const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co';
const TMDB_API_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_POSTER_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/w1280';
const SHOWCASE_FETCH_TIMEOUT_MS = 3500;

const ALLOWED_SHOWCASE_IMAGE_HOSTS = new Set<string>([
  'image.tmdb.org',
  's4.anilist.co',
]);

const ANILIST_ID_TO_SHOWCASE_ID: Readonly<Record<number, ShowcaseMediaId>> = {
  154587: 'frieren',
  161645: 'apothecary',
  5114: 'fma-brotherhood',
  9253: 'steins-gate',
  16498: 'attack-on-titan',
  101348: 'vinland-saga',
  1: 'cowboy-bebop',
  1535: 'death-note',
  113415: 'jujutsu-kaisen',
  21507: 'mob-psycho',
};

const ANILIST_SHOWCASE_IDS = Object.keys(ANILIST_ID_TO_SHOWCASE_ID).map(Number);

const ANILIST_SHOWCASE_QUERY = `
query ShowcaseAnimeMedia($ids: [Int!]) {
  Page(perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id
      coverImage {
        extraLarge
        large
      }
      bannerImage
    }
  }
}
`.trim();

interface TmdbShowcaseTarget {
  id: ShowcaseMediaId;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}

const TMDB_SHOWCASE_TARGETS: readonly TmdbShowcaseTarget[] = [
  { id: 'dune-2', mediaType: 'movie', tmdbId: 693134 },
  { id: 'past-lives', mediaType: 'movie', tmdbId: 666277 },
  { id: 'severance', mediaType: 'tv', tmdbId: 95396 },
  { id: 'shogun', mediaType: 'tv', tmdbId: 126308 },
  { id: 'oppenheimer', mediaType: 'movie', tmdbId: 872585 },
  { id: 'parasite', mediaType: 'movie', tmdbId: 496243 },
  { id: 'poor-things', mediaType: 'movie', tmdbId: 792307 },
  { id: 'everything-everywhere', mediaType: 'movie', tmdbId: 545611 },
  { id: 'spider-verse', mediaType: 'movie', tmdbId: 569094 },
  { id: 'anatomy-of-a-fall', mediaType: 'movie', tmdbId: 915935 },
  { id: 'perfect-days', mediaType: 'movie', tmdbId: 976893 },
  { id: 'the-batman', mediaType: 'movie', tmdbId: 414906 },
  { id: 'the-bear', mediaType: 'tv', tmdbId: 136315 },
  { id: 'succession', mediaType: 'tv', tmdbId: 76331 },
  { id: 'andor', mediaType: 'tv', tmdbId: 83867 },
  { id: 'arcane', mediaType: 'tv', tmdbId: 94605 },
  { id: 'the-last-of-us', mediaType: 'tv', tmdbId: 100088 },
  { id: 'dark', mediaType: 'tv', tmdbId: 70523 },
  { id: 'better-call-saul', mediaType: 'tv', tmdbId: 60059 },
  { id: 'chernobyl', mediaType: 'tv', tmdbId: 87108 },
];

/** Every title with a known artwork source. */
export const SHOWCASE_MEDIA_IDS: readonly ShowcaseMediaId[] = [
  ...Object.values(ANILIST_ID_TO_SHOWCASE_ID),
  ...TMDB_SHOWCASE_TARGETS.map((target) => target.id),
];

const anilistShowcaseMediaItemSchema = z.object({
  id: z.number().int(),
  coverImage: z
    .object({
      extraLarge: z.string().nullable().optional(),
      large: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  bannerImage: z.string().nullable().optional(),
});

const anilistShowcaseResponseSchema = z.object({
  data: z
    .object({
      Page: z
        .object({
          media: z
            .array(anilistShowcaseMediaItemSchema.nullable())
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  errors: z
    .array(
      z.object({
        message: z.string().optional(),
      }),
    )
    .optional(),
});

const tmdbShowcaseDetailsSchema = z.object({
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
});

const tmdbTrendingMovieItemSchema = z.object({
  id: z.number().int(),
  title: z.string().nullable().optional(),
  adult: z.boolean().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
});

const tmdbTrendingMoviesResponseSchema = z.object({
  results: z.array(tmdbTrendingMovieItemSchema).optional(),
});

const tmdbTrendingTvItemSchema = z.object({
  id: z.number().int(),
  name: z.string().nullable().optional(),
  adult: z.boolean().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  backdrop_path: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  vote_average: z.number().nullable().optional(),
  genre_ids: z.array(z.number().int()).nullable().optional(),
  original_language: z.string().nullable().optional(),
});

const tmdbTrendingTvResponseSchema = z.object({
  results: z.array(tmdbTrendingTvItemSchema).optional(),
});

const anilistTrendingAnimeItemSchema = z.object({
  id: z.number().int(),
  title: z
    .object({
      english: z.string().nullable().optional(),
      romaji: z.string().nullable().optional(),
      native: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  coverImage: z
    .object({
      extraLarge: z.string().nullable().optional(),
      large: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  bannerImage: z.string().nullable().optional(),
  averageScore: z.number().nullable().optional(),
  seasonYear: z.number().int().nullable().optional(),
  startDate: z
    .object({
      year: z.number().int().nullable().optional(),
    })
    .nullable()
    .optional(),
  episodes: z.number().int().nullable().optional(),
  description: z.string().nullable().optional(),
});

const anilistTrendingResponseSchema = z.object({
  data: z
    .object({
      Page: z
        .object({
          media: z
            .array(anilistTrendingAnimeItemSchema.nullable())
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  errors: z
    .array(
      z.object({
        message: z.string().optional(),
      }),
    )
    .optional(),
});

export function sanitizeShowcaseImageUrl(
  url: string | null | undefined,
): string | null {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }

    if (parsed.username || parsed.password) {
      return null;
    }

    if (!ALLOWED_SHOWCASE_IMAGE_HOSTS.has(parsed.hostname)) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function buildTmdbImageUrl(
  baseUrl: string,
  path: string | null | undefined,
): string | null {
  const trimmed = path?.trim();
  if (!trimmed || !trimmed.startsWith('/')) {
    return null;
  }

  return sanitizeShowcaseImageUrl(`${baseUrl}${trimmed}`);
}

function applyTmdbAuth(url: URL, headers: Record<string, string>): boolean {
  const readAccessToken = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const apiKey = process.env.TMDB_API_KEY?.trim();

  if (readAccessToken) {
    headers.Authorization = `Bearer ${readAccessToken}`;
    return true;
  }

  if (apiKey) {
    url.searchParams.set('api_key', apiKey);
    return true;
  }

  return false;
}

async function fetchAniListShowcaseMedia(): Promise<ShowcaseMediaMap> {
  const result: ShowcaseMediaMap = {};

  try {
    const response = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: ANILIST_SHOWCASE_QUERY,
        variables: {
          ids: ANILIST_SHOWCASE_IDS,
        },
      }),
      signal: AbortSignal.timeout(SHOWCASE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return result;
    }

    const payload: unknown = await response.json();
    const parsed = anilistShowcaseResponseSchema.safeParse(payload);
    if (!parsed.success) {
      return result;
    }

    if (Array.isArray(parsed.data.errors) && parsed.data.errors.length > 0) {
      return result;
    }

    const mediaList = parsed.data.data?.Page?.media ?? [];
    for (const item of mediaList) {
      if (!item) {
        continue;
      }

      const showcaseId = ANILIST_ID_TO_SHOWCASE_ID[item.id];
      if (!showcaseId) {
        continue;
      }

      const posterUrl =
        sanitizeShowcaseImageUrl(item.coverImage?.extraLarge) ??
        sanitizeShowcaseImageUrl(item.coverImage?.large);
      const backdropUrl = sanitizeShowcaseImageUrl(item.bannerImage);

      result[showcaseId] = {
        posterUrl,
        backdropUrl,
      };
    }

    return result;
  } catch {
    return result;
  }
}

async function fetchSingleTmdbShowcaseItem(
  target: TmdbShowcaseTarget,
): Promise<[ShowcaseMediaId, ShowcaseMediaArtwork] | null> {
  const url = new URL(
    `${TMDB_API_BASE_URL}/${target.mediaType}/${target.tmdbId}`,
  );
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (!applyTmdbAuth(url, headers)) {
    return null;
  }

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(SHOWCASE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();
    const parsed = tmdbShowcaseDetailsSchema.safeParse(payload);
    if (!parsed.success) {
      return null;
    }

    const posterUrl = buildTmdbImageUrl(
      TMDB_POSTER_BASE_URL,
      parsed.data.poster_path,
    );
    const backdropUrl = buildTmdbImageUrl(
      TMDB_BACKDROP_BASE_URL,
      parsed.data.backdrop_path,
    );

    return [
      target.id,
      {
        posterUrl,
        backdropUrl,
      },
    ];
  } catch {
    return null;
  }
}

async function fetchTmdbShowcaseMedia(): Promise<ShowcaseMediaMap> {
  const result: ShowcaseMediaMap = {};

  const hasReadAccessToken = Boolean(process.env.TMDB_READ_ACCESS_TOKEN?.trim());
  const hasApiKey = Boolean(process.env.TMDB_API_KEY?.trim());
  if (!hasReadAccessToken && !hasApiKey) {
    return result;
  }

  const settled = await Promise.allSettled(
    TMDB_SHOWCASE_TARGETS.map((target) => fetchSingleTmdbShowcaseItem(target)),
  );

  for (const outcome of settled) {
    if (outcome.status === 'fulfilled' && outcome.value !== null) {
      const [id, artwork] = outcome.value;
      result[id] = artwork;
    }
  }

  return result;
}

export async function fetchShowcaseMediaUncached(): Promise<ShowcaseMediaMap> {
  const [anilistOutcome, tmdbOutcome] = await Promise.allSettled([
    fetchAniListShowcaseMedia(),
    fetchTmdbShowcaseMedia(),
  ]);

  const combined: ShowcaseMediaMap = {};

  if (anilistOutcome.status === 'fulfilled') {
    Object.assign(combined, anilistOutcome.value);
  }

  if (tmdbOutcome.status === 'fulfilled') {
    Object.assign(combined, tmdbOutcome.value);
  }

  return combined;
}

export async function getShowcaseMedia(): Promise<ShowcaseMediaMap> {
  'use cache';
  cacheLife('days');

  return fetchShowcaseMediaUncached();
}

function extractYearFromDate(dateStr: string | null | undefined): string {
  if (!dateStr) {
    return '';
  }

  const match = /^(\d{4})/.exec(dateStr.trim());
  return match ? match[1] : '';
}

function extractYearFromNumber(year: number | null | undefined): string {
  if (
    typeof year === 'number' &&
    Number.isInteger(year) &&
    year >= 1000 &&
    year <= 9999
  ) {
    return String(year);
  }

  return '';
}

function truncateSynopsis(
  raw: string | null | undefined,
  maxLength = HERO_SYNOPSIS_MAX_LENGTH,
): string {
  if (!raw) {
    return '';
  }

  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= maxLength) {
    return collapsed;
  }

  const slice = collapsed.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut =
    lastSpace >= Math.floor(maxLength * 0.6)
      ? slice.slice(0, lastSpace)
      : slice;

  return `${cut.replace(/[,.;:!?-]+$/, '').trim()}…`;
}

function formatTmdbScore(voteAverage: number | null | undefined): string {
  if (
    typeof voteAverage === 'number' &&
    Number.isFinite(voteAverage) &&
    voteAverage > 0
  ) {
    return voteAverage.toFixed(1);
  }

  return '8.5';
}

function formatAniListScore(averageScore: number | null | undefined): string {
  if (
    typeof averageScore === 'number' &&
    Number.isFinite(averageScore) &&
    averageScore > 0
  ) {
    return (averageScore / 10).toFixed(1);
  }

  return '8.5';
}

async function fetchTmdbTrendingMovies(): Promise<HeroShowcaseItem[]> {
  const url = new URL(`${TMDB_API_BASE_URL}/trending/movie/week`);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('include_adult', 'false');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (!applyTmdbAuth(url, headers)) {
    return [];
  }

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(SHOWCASE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return [];
    }

    const payload: unknown = await response.json();
    const parsed = tmdbTrendingMoviesResponseSchema.safeParse(payload);
    if (!parsed.success) {
      return [];
    }

    const items: HeroShowcaseItem[] = [];
    for (const movie of parsed.data.results ?? []) {
      if (items.length >= HERO_POOL_MAX_PER_SOURCE) {
        break;
      }

      if (movie.adult === true) {
        continue;
      }

      const title = movie.title?.trim();
      const synopsis = truncateSynopsis(movie.overview);
      const posterUrl = buildTmdbImageUrl(
        TMDB_POSTER_BASE_URL,
        movie.poster_path,
      );
      const backdropUrl = buildTmdbImageUrl(
        TMDB_BACKDROP_BASE_URL,
        movie.backdrop_path,
      );

      if (!title || !synopsis || !posterUrl || !backdropUrl) {
        continue;
      }

      const year = extractYearFromDate(movie.release_date);
      const releaseYear = year ? Number.parseInt(year, 10) : null;

      items.push({
        id: `tmdb:movie:${movie.id}`,
        externalId: String(movie.id),
        formatKey: 'movie',
        source: 'TMDB',
        title,
        year,
        releaseYear,
        totalEpisodes: 1,
        score: formatTmdbScore(movie.vote_average),
        progress: '1 / 1',
        synopsis,
        posterUrl,
        backdropUrl,
      });
    }

    return items;
  } catch {
    return [];
  }
}

async function fetchTmdbTrendingTv(): Promise<HeroShowcaseItem[]> {
  const url = new URL(`${TMDB_API_BASE_URL}/trending/tv/week`);
  url.searchParams.set('language', 'en-US');
  url.searchParams.set('include_adult', 'false');

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (!applyTmdbAuth(url, headers)) {
    return [];
  }

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(SHOWCASE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return [];
    }

    const payload: unknown = await response.json();
    const parsed = tmdbTrendingTvResponseSchema.safeParse(payload);
    if (!parsed.success) {
      return [];
    }

    const items: HeroShowcaseItem[] = [];
    for (const show of parsed.data.results ?? []) {
      if (items.length >= HERO_POOL_MAX_PER_SOURCE) {
        break;
      }

      if (show.adult === true) {
        continue;
      }

      const genreIds = show.genre_ids ?? [];
      if (genreIds.includes(16) && show.original_language === 'ja') {
        continue;
      }

      const title = show.name?.trim();
      const synopsis = truncateSynopsis(show.overview);
      const posterUrl = buildTmdbImageUrl(
        TMDB_POSTER_BASE_URL,
        show.poster_path,
      );
      const backdropUrl = buildTmdbImageUrl(
        TMDB_BACKDROP_BASE_URL,
        show.backdrop_path,
      );

      if (!title || !synopsis || !posterUrl || !backdropUrl) {
        continue;
      }

      const year = extractYearFromDate(show.first_air_date);
      const releaseYear = year ? Number.parseInt(year, 10) : null;

      items.push({
        id: `tmdb:tv:${show.id}`,
        externalId: String(show.id),
        formatKey: 'tv',
        source: 'TMDB',
        title,
        year,
        releaseYear,
        totalEpisodes: null,
        score: formatTmdbScore(show.vote_average),
        progress: 'Top',
        synopsis,
        posterUrl,
        backdropUrl,
      });
    }

    return items;
  } catch {
    return [];
  }
}

async function fetchAniListTrendingAnime(): Promise<HeroShowcaseItem[]> {
  try {
    const response = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: ANILIST_HERO_TRENDING_QUERY,
      }),
      signal: AbortSignal.timeout(SHOWCASE_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return [];
    }

    const payload: unknown = await response.json();
    const parsed = anilistTrendingResponseSchema.safeParse(payload);
    if (!parsed.success) {
      return [];
    }

    if (Array.isArray(parsed.data.errors) && parsed.data.errors.length > 0) {
      return [];
    }

    const items: HeroShowcaseItem[] = [];
    for (const media of parsed.data.data?.Page?.media ?? []) {
      if (items.length >= HERO_POOL_MAX_PER_SOURCE) {
        break;
      }

      if (!media) {
        continue;
      }

      const title =
        media.title?.english?.trim() ||
        media.title?.romaji?.trim() ||
        media.title?.native?.trim() ||
        '';
      const posterUrl =
        sanitizeShowcaseImageUrl(media.coverImage?.extraLarge) ??
        sanitizeShowcaseImageUrl(media.coverImage?.large);
      const backdropUrl = sanitizeShowcaseImageUrl(media.bannerImage);
      const cleanedDescription = sanitizeDescription(media.description);
      const synopsis = truncateSynopsis(cleanedDescription);

      if (!title || !posterUrl || !backdropUrl || !synopsis) {
        continue;
      }

      const totalEpisodes =
        typeof media.episodes === 'number' && media.episodes > 0
          ? media.episodes
          : null;
      const episodes = totalEpisodes !== null ? `${totalEpisodes} ep.` : 'Top';
      const year = extractYearFromNumber(
        media.seasonYear ?? media.startDate?.year,
      );
      const releaseYear = year ? Number.parseInt(year, 10) : null;

      items.push({
        id: `anilist:anime:${media.id}`,
        externalId: String(media.id),
        formatKey: 'anime',
        source: 'AniList',
        title,
        year,
        releaseYear,
        totalEpisodes,
        score: formatAniListScore(media.averageScore),
        progress: episodes,
        synopsis,
        posterUrl,
        backdropUrl,
      });
    }

    return items;
  } catch {
    return [];
  }
}

function interleaveHeroPools(
  movies: readonly HeroShowcaseItem[],
  tv: readonly HeroShowcaseItem[],
  anime: readonly HeroShowcaseItem[],
  maxItems = HERO_POOL_MAX_ITEMS,
): HeroShowcaseItem[] {
  const buckets = [movies, tv, anime];
  const maxLength = Math.max(movies.length, tv.length, anime.length);
  const combined: HeroShowcaseItem[] = [];
  const seenIds = new Set<string>();

  for (let idx = 0; idx < maxLength && combined.length < maxItems; idx += 1) {
    for (const bucket of buckets) {
      if (combined.length >= maxItems) {
        break;
      }

      const item = bucket[idx];
      if (!item || seenIds.has(item.id)) {
        continue;
      }

      seenIds.add(item.id);
      combined.push(item);
    }
  }

  return combined;
}

export async function fetchHeroShowcasePoolUncached(
  maxItems = HERO_POOL_MAX_ITEMS,
): Promise<HeroShowcaseItem[]> {
  const [moviesOutcome, tvOutcome, animeOutcome] = await Promise.allSettled([
    fetchTmdbTrendingMovies(),
    fetchTmdbTrendingTv(),
    fetchAniListTrendingAnime(),
  ]);

  const movies =
    moviesOutcome.status === 'fulfilled' ? moviesOutcome.value : [];
  const tv = tvOutcome.status === 'fulfilled' ? tvOutcome.value : [];
  const anime = animeOutcome.status === 'fulfilled' ? animeOutcome.value : [];

  return interleaveHeroPools(movies, tv, anime, maxItems);
}

async function getTrendingPool(): Promise<HeroShowcaseItem[]> {
  'use cache';
  cacheLife('hours');

  try {
    return await fetchHeroShowcasePoolUncached(TRENDING_POOL_MAX_ITEMS);
  } catch {
    return [];
  }
}

export async function getHeroShowcasePool(): Promise<HeroShowcaseItem[]> {
  return (await getTrendingPool()).slice(0, HERO_POOL_MAX_ITEMS);
}

/** Up to 30 trending titles, alternating movie, TV and anime. */
export async function getLandingSearchRecommendations(): Promise<
  UnifiedMediaItem[]
> {
  return heroPoolToUnifiedMediaItems(await getTrendingPool());
}

export function heroPoolToUnifiedMediaItems(
  pool: readonly HeroShowcaseItem[],
): UnifiedMediaItem[] {
  return pool.map((item) => ({
    externalId: item.externalId,
    source: item.source === 'AniList' ? 'anilist' : 'tmdb',
    type: item.formatKey,
    title: item.title,
    originalTitle: null,
    posterUrl: item.posterUrl,
    releaseYear: item.releaseYear,
    totalEpisodes: item.totalEpisodes,
    overview: item.synopsis || null,
  }));
}

export async function getSpotlightRecommendations(): Promise<
  UnifiedMediaItem[]
> {
  const pool = await getHeroShowcasePool();
  return heroPoolToUnifiedMediaItems(pool);
}
