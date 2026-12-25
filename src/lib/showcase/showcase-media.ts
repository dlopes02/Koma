import { cacheLife } from 'next/cache';
import { z } from 'zod';

export type ShowcaseMediaId =
  | 'frieren'
  | 'dune-2'
  | 'severance'
  | 'past-lives'
  | 'shogun'
  | 'apothecary';

export interface ShowcaseMediaArtwork {
  posterUrl: string | null;
  backdropUrl: string | null;
}

export type ShowcaseMediaMap = Partial<
  Record<ShowcaseMediaId, ShowcaseMediaArtwork>
>;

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
};

const ANILIST_SHOWCASE_IDS = [154587, 161645] as const;

const ANILIST_SHOWCASE_QUERY = `
query ShowcaseAnimeMedia($ids: [Int!]) {
  Page(perPage: 10) {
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
