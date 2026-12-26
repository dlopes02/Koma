import { z } from 'zod';
import type {
  TvSeasonDTO,
  TvSeasonsResponse,
  UnifiedMediaItem,
} from '@/types/media';
import type {
  AdapterCandidateItem,
  MediaProviderAdapter,
  SearchProviderOptions,
} from './types';

export const TMDB_API_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const TMDB_TIMEOUT_MS = 4000;
const TMDB_ANIMATION_GENRE_ID = 16;

const tmdbSearchEnvelopeSchema = z.object({
  results: z.array(z.unknown()),
});

const tmdbTvDetailsSchema = z.object({
  number_of_episodes: z.number().nullable().optional(),
});

const tmdbTvSeasonItemSchema = z.object({
  season_number: z.number().int(),
  name: z.string().nullable().optional(),
  episode_count: z.number().int().nullable().optional(),
  air_date: z.string().nullable().optional(),
});

const tmdbTvSeasonsDetailsSchema = z.object({
  number_of_episodes: z.number().nullable().optional(),
  seasons: z.array(z.unknown()).optional(),
});

const tmdbMediaItemSchema = z.object({
  id: z.number().int(),
  media_type: z.string().optional(),
  title: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  original_title: z.string().nullable().optional(),
  original_name: z.string().nullable().optional(),
  poster_path: z.string().nullable().optional(),
  release_date: z.string().nullable().optional(),
  first_air_date: z.string().nullable().optional(),
  overview: z.string().nullable().optional(),
  genre_ids: z.array(z.number()).nullable().optional(),
  original_language: z.string().nullable().optional(),
  popularity: z.number().nullable().optional(),
});

type TmdbRawItem = z.infer<typeof tmdbMediaItemSchema>;

export function extractReleaseYear(dateValue: string | null | undefined): number | null {
  if (!dateValue) {
    return null;
  }

  const match = /^(\d{4})/.exec(dateValue.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  return Number.isInteger(year) && year >= 1000 && year <= 9999 ? year : null;
}

function normalizeOriginalTitle(
  originalTitle: string | null | undefined,
  title: string,
): string | null {
  const trimmed = originalTitle?.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.toLowerCase() === title.toLowerCase()) {
    return null;
  }

  return trimmed;
}

export function buildSignal(externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(TMDB_TIMEOUT_MS);
  return externalSignal
    ? AbortSignal.any([externalSignal, timeoutSignal])
    : timeoutSignal;
}

function normalizeTmdbItem(
  raw: TmdbRawItem,
  resolvedType: 'movie' | 'tv',
): AdapterCandidateItem | null {
  const rawTitle = resolvedType === 'movie' ? raw.title : raw.name;
  const title = rawTitle?.trim();
  if (!title) {
    return null;
  }

  const rawOriginalTitle =
    resolvedType === 'movie' ? raw.original_title : raw.original_name;
  const rawDate =
    resolvedType === 'movie' ? raw.release_date : raw.first_air_date;

  const posterPath = raw.poster_path?.trim();
  const posterUrl = posterPath ? `${TMDB_IMAGE_BASE_URL}${posterPath}` : null;
  const overview = raw.overview?.trim() || null;

  const item: UnifiedMediaItem = {
    externalId: String(raw.id),
    source: 'tmdb',
    type: resolvedType,
    title,
    originalTitle: normalizeOriginalTitle(rawOriginalTitle, title),
    posterUrl,
    releaseYear: extractReleaseYear(rawDate),
    totalEpisodes: resolvedType === 'movie' ? 1 : null,
    overview,
  };

  const isJapaneseAnimation = Boolean(
    raw.genre_ids?.includes(TMDB_ANIMATION_GENRE_ID) &&
      raw.original_language === 'ja',
  );

  const popularity =
    typeof raw.popularity === 'number' && Number.isFinite(raw.popularity)
      ? raw.popularity
      : 0;

  return {
    item,
    isJapaneseAnimation,
    popularity,
  };
}

export function applyTmdbAuth(
  url: URL,
  headers: Record<string, string>,
): boolean {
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

export class TmdbAdapter implements MediaProviderAdapter {
  readonly source = 'tmdb' as const;

  async search(options: SearchProviderOptions): Promise<AdapterCandidateItem[]> {
    if (options.type === 'anime') {
      return [];
    }

    const endpoint =
      options.type === 'movie'
        ? '/search/movie'
        : options.type === 'tv'
          ? '/search/tv'
          : '/search/multi';

    const url = new URL(`${TMDB_API_BASE_URL}${endpoint}`);
    url.searchParams.set('query', options.query);
    url.searchParams.set('include_adult', 'false');
    url.searchParams.set('page', '1');

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (!applyTmdbAuth(url, headers)) {
      throw new Error(
        'TMDB credentials are not configured (TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY).',
      );
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: buildSignal(options.signal),
    });

    if (!response.ok) {
      throw new Error(`TMDB request failed with HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    const parsedEnvelope = tmdbSearchEnvelopeSchema.safeParse(payload);

    if (!parsedEnvelope.success) {
      throw new Error('TMDB returned an unexpected response payload.');
    }

    const candidates: AdapterCandidateItem[] = [];

    for (const rawEntry of parsedEnvelope.data.results) {
      const parsedItem = tmdbMediaItemSchema.safeParse(rawEntry);
      if (!parsedItem.success) {
        continue;
      }

      const raw = parsedItem.data;
      let resolvedType: 'movie' | 'tv';

      if (options.type === 'all') {
        if (raw.media_type !== 'movie' && raw.media_type !== 'tv') {
          continue;
        }
        resolvedType = raw.media_type;
      } else {
        resolvedType = options.type;
      }

      const candidate = normalizeTmdbItem(raw, resolvedType);
      if (candidate) {
        candidates.push(candidate);
      }
    }

    if (options.type !== 'all') {
      return candidates.slice(0, options.limit);
    }

    return candidates;
  }

  async getTvTotalEpisodes(
    externalId: string,
    signal?: AbortSignal,
  ): Promise<number | null> {
    const trimmedId = externalId.trim();
    if (!trimmedId) {
      return null;
    }

    const url = new URL(
      `${TMDB_API_BASE_URL}/tv/${encodeURIComponent(trimmedId)}`,
    );
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (!applyTmdbAuth(url, headers)) {
      console.error(
        '[TmdbAdapter.getTvTotalEpisodes] TMDB credentials are not configured.',
      );
      return null;
    }

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers,
        signal: buildSignal(signal),
      });

      if (!response.ok) {
        console.error(
          `[TmdbAdapter.getTvTotalEpisodes] TMDB request failed with HTTP ${response.status} for externalId=${trimmedId}.`,
        );
        return null;
      }

      const payload: unknown = await response.json();
      const parsed = tmdbTvDetailsSchema.safeParse(payload);
      if (!parsed.success) {
        console.error(
          `[TmdbAdapter.getTvTotalEpisodes] TMDB returned an unexpected payload for externalId=${trimmedId}.`,
        );
        return null;
      }

      const total = parsed.data.number_of_episodes;
      if (typeof total === 'number' && Number.isInteger(total) && total > 0) {
        return total;
      }

      return null;
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      console.error(
        `[TmdbAdapter.getTvTotalEpisodes] Failed to fetch TV details (${reason}) for externalId=${trimmedId}.`,
      );
      return null;
    }
  }

  async getTvSeasons(
    externalId: string,
    signal?: AbortSignal,
  ): Promise<TvSeasonsResponse | null> {
    const trimmedId = externalId.trim();
    if (!trimmedId) {
      return null;
    }

    const url = new URL(
      `${TMDB_API_BASE_URL}/tv/${encodeURIComponent(trimmedId)}`,
    );
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (!applyTmdbAuth(url, headers)) {
      console.error(
        '[TmdbAdapter.getTvSeasons] TMDB credentials are not configured.',
      );
      return null;
    }

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers,
        signal: buildSignal(signal),
      });

      if (!response.ok) {
        console.error(
          `[TmdbAdapter.getTvSeasons] TMDB request failed with HTTP ${response.status} for externalId=${trimmedId}.`,
        );
        return null;
      }

      const payload: unknown = await response.json();
      const parsed = tmdbTvSeasonsDetailsSchema.safeParse(payload);
      if (!parsed.success) {
        console.error(
          `[TmdbAdapter.getTvSeasons] TMDB returned an unexpected payload for externalId=${trimmedId}.`,
        );
        return null;
      }

      const seasonsByNumber = new Map<number, TvSeasonDTO>();

      for (const rawSeason of parsed.data.seasons ?? []) {
        const parsedSeason = tmdbTvSeasonItemSchema.safeParse(rawSeason);
        if (!parsedSeason.success) {
          continue;
        }

        const { season_number, name, episode_count, air_date } =
          parsedSeason.data;

        if (
          season_number <= 0 ||
          typeof episode_count !== 'number' ||
          episode_count <= 0
        ) {
          continue;
        }

        const normalizedName = name?.trim() || `Season ${season_number}`;
        seasonsByNumber.set(season_number, {
          seasonNumber: season_number,
          name: normalizedName,
          episodeCount: episode_count,
          airYear: extractReleaseYear(air_date),
        });
      }

      const seasons = Array.from(seasonsByNumber.values()).sort(
        (a, b) => a.seasonNumber - b.seasonNumber,
      );

      const rawTotal = parsed.data.number_of_episodes;
      const totalEpisodes =
        typeof rawTotal === 'number' &&
        Number.isInteger(rawTotal) &&
        rawTotal > 0
          ? rawTotal
          : null;

      return {
        externalId: trimmedId,
        totalEpisodes,
        seasons,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      console.error(
        `[TmdbAdapter.getTvSeasons] Failed to fetch TV seasons (${reason}) for externalId=${trimmedId}.`,
      );
      return null;
    }
  }
}
