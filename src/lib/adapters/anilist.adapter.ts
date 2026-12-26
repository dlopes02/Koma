import { z } from 'zod';
import type { UnifiedMediaItem } from '@/types/media';
import type {
  AdapterCandidateItem,
  MediaProviderAdapter,
  SearchProviderOptions,
} from './types';

export const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co';
const ANILIST_TIMEOUT_MS = 4000;

const SEARCH_ANIME_QUERY = `
query SearchAnime($search: String!, $perPage: Int!) {
  Page(page: 1, perPage: $perPage) {
    media(search: $search, type: ANIME, isAdult: false, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
      id
      title {
        english
        romaji
        native
      }
      coverImage {
        large
        extraLarge
      }
      seasonYear
      startDate {
        year
      }
      episodes
      popularity
      description(asHtml: false)
    }
  }
}
`.trim();

const anilistMediaSchema = z.object({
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
      large: z.string().nullable().optional(),
      extraLarge: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  seasonYear: z.number().int().nullable().optional(),
  startDate: z
    .object({
      year: z.number().int().nullable().optional(),
    })
    .nullable()
    .optional(),
  episodes: z.number().int().nullable().optional(),
  popularity: z.number().nullable().optional(),
  description: z.string().nullable().optional(),
});

const anilistResponseSchema = z.object({
  data: z
    .object({
      Page: z
        .object({
          media: z.array(anilistMediaSchema.nullable()).nullable().optional(),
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

type AniListRawMedia = z.infer<typeof anilistMediaSchema>;

export function buildSignal(externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(ANILIST_TIMEOUT_MS);
  return externalSignal
    ? AbortSignal.any([externalSignal, timeoutSignal])
    : timeoutSignal;
}

export function sanitizeDescription(
  text: string | null | undefined,
): string | null {
  if (!text) {
    return null;
  }

  const withoutHtml = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '');

  const decoded = withoutHtml
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');

  const normalized = decoded
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return normalized.length > 0 ? normalized : null;
}

function normalizeAniListItem(
  media: AniListRawMedia,
): AdapterCandidateItem | null {
  const english = media.title?.english?.trim() || null;
  const romaji = media.title?.romaji?.trim() || null;
  const nativeTitle = media.title?.native?.trim() || null;

  const title = english || romaji || nativeTitle;
  if (!title) {
    return null;
  }

  const normalizedTitleLower = title.toLowerCase();
  const originalTitle =
    [romaji, nativeTitle].find(
      (candidate): candidate is string =>
        candidate !== null && candidate.toLowerCase() !== normalizedTitleLower,
    ) ?? null;

  const posterUrl =
    media.coverImage?.large?.trim() ||
    media.coverImage?.extraLarge?.trim() ||
    null;

  const releaseYear = media.seasonYear ?? media.startDate?.year ?? null;
  const totalEpisodes =
    typeof media.episodes === 'number' && media.episodes > 0
      ? media.episodes
      : null;

  const item: UnifiedMediaItem = {
    externalId: String(media.id),
    source: 'anilist',
    type: 'anime',
    title,
    originalTitle,
    posterUrl,
    releaseYear,
    totalEpisodes,
    overview: sanitizeDescription(media.description),
  };

  const popularity =
    typeof media.popularity === 'number' && Number.isFinite(media.popularity)
      ? media.popularity
      : 0;

  return {
    item,
    popularity,
  };
}

export class AniListAdapter implements MediaProviderAdapter {
  readonly source = 'anilist' as const;

  async search(options: SearchProviderOptions): Promise<AdapterCandidateItem[]> {
    if (options.type !== 'all' && options.type !== 'anime') {
      return [];
    }

    const response = await fetch(ANILIST_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: SEARCH_ANIME_QUERY,
        variables: {
          search: options.query,
          perPage: options.limit,
        },
      }),
      signal: buildSignal(options.signal),
    });

    if (!response.ok) {
      throw new Error(`AniList request failed with HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    const parsed = anilistResponseSchema.safeParse(payload);

    if (!parsed.success) {
      throw new Error('AniList returned an unexpected response payload.');
    }

    if (Array.isArray(parsed.data.errors) && parsed.data.errors.length > 0) {
      const firstMessage =
        parsed.data.errors[0]?.message ?? 'GraphQL query error';
      throw new Error(`AniList GraphQL error: ${firstMessage}`);
    }

    const mediaList = parsed.data.data?.Page?.media ?? [];
    const candidates: AdapterCandidateItem[] = [];

    for (const media of mediaList) {
      if (!media) {
        continue;
      }

      const candidate = normalizeAniListItem(media);
      if (candidate) {
        candidates.push(candidate);
      }
    }

    return candidates.slice(0, options.limit);
  }
}
