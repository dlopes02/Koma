import { z } from 'zod';
import {
  ANILIST_GRAPHQL_URL,
  buildSignal as buildAniListSignal,
  sanitizeDescription,
} from '@/lib/adapters/anilist.adapter';
import {
  applyTmdbAuth,
  buildSignal as buildTmdbSignal,
  extractReleaseYear,
  TMDB_API_BASE_URL,
} from '@/lib/adapters/tmdb.adapter';
import type { Locale } from '@/lib/i18n/types';
import type { MediaDetailsDTO, MediaType } from '@/types/media';

const TMDB_IMAGE_ROOT = 'https://image.tmdb.org/t/p';
const CAST_LIMIT = 12;
const IMAGE_LIMIT = 9;
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{6,20}$/;

const optionalText = z.string().nullable().optional();
const optionalNumber = z.number().nullable().optional();

const namedSchema = z.object({ name: optionalText });

const tmdbDetailsSchema = z.object({
  adult: z.boolean().optional(),
  title: optionalText,
  name: optionalText,
  original_title: optionalText,
  original_name: optionalText,
  overview: optionalText,
  poster_path: optionalText,
  backdrop_path: optionalText,
  release_date: optionalText,
  first_air_date: optionalText,
  runtime: optionalNumber,
  episode_run_time: z.array(z.number()).nullable().optional(),
  last_episode_to_air: z
    .object({ runtime: optionalNumber })
    .nullable()
    .optional(),
  'season/1': z
    .object({
      episodes: z.array(z.object({ runtime: optionalNumber })).optional(),
    })
    .optional(),
  number_of_seasons: optionalNumber,
  number_of_episodes: optionalNumber,
  vote_average: optionalNumber,
  genres: z.array(namedSchema).nullable().optional(),
  created_by: z.array(namedSchema).nullable().optional(),
  credits: z
    .object({
      cast: z
        .array(
          z.object({
            name: optionalText,
            character: optionalText,
            profile_path: optionalText,
          }),
        )
        .optional(),
      crew: z
        .array(z.object({ name: optionalText, job: optionalText }))
        .optional(),
    })
    .optional(),
  aggregate_credits: z
    .object({
      cast: z
        .array(
          z.object({
            name: optionalText,
            profile_path: optionalText,
            roles: z
              .array(z.object({ character: optionalText }))
              .nullable()
              .optional(),
          }),
        )
        .optional(),
    })
    .optional(),
  videos: z
    .object({
      results: z
        .array(
          z.object({
            key: optionalText,
            site: optionalText,
            type: optionalText,
            official: z.boolean().optional(),
            iso_639_1: optionalText,
          }),
        )
        .optional(),
    })
    .optional(),
  images: z
    .object({
      backdrops: z.array(z.object({ file_path: optionalText })).optional(),
    })
    .optional(),
  translations: z
    .object({
      translations: z
        .array(
          z.object({
            iso_639_1: optionalText,
            data: z.object({ overview: optionalText }).nullable().optional(),
          }),
        )
        .optional(),
    })
    .optional(),
});

type TmdbDetails = z.infer<typeof tmdbDetailsSchema>;

const ANIME_DETAILS_QUERY = `
query AnimeDetails($id: Int!) {
  Media(id: $id, type: ANIME) {
    isAdult
    title { english romaji native }
    description(asHtml: false)
    coverImage { extraLarge large }
    bannerImage
    seasonYear
    startDate { year }
    episodes
    duration
    averageScore
    genres
    studios(isMain: true) { nodes { name } }
    trailer { id site }
    streamingEpisodes { thumbnail }
    characters(sort: [ROLE, RELEVANCE, ID], perPage: ${CAST_LIMIT}) {
      edges {
        node { name { full } image { large } }
        voiceActors(language: JAPANESE, sort: [RELEVANCE, ID]) {
          name { full }
          image { large }
        }
      }
    }
  }
}
`.trim();

const anilistPersonSchema = z.object({
  name: z.object({ full: optionalText }).nullable().optional(),
  image: z.object({ large: optionalText }).nullable().optional(),
});

const anilistDetailsSchema = z.object({
  isAdult: z.boolean().nullable().optional(),
  title: z
    .object({
      english: optionalText,
      romaji: optionalText,
      native: optionalText,
    })
    .nullable()
    .optional(),
  description: optionalText,
  coverImage: z
    .object({ extraLarge: optionalText, large: optionalText })
    .nullable()
    .optional(),
  bannerImage: optionalText,
  seasonYear: optionalNumber,
  startDate: z.object({ year: optionalNumber }).nullable().optional(),
  episodes: optionalNumber,
  duration: optionalNumber,
  averageScore: optionalNumber,
  genres: z.array(z.string().nullable()).nullable().optional(),
  studios: z
    .object({ nodes: z.array(namedSchema.nullable()).nullable().optional() })
    .nullable()
    .optional(),
  trailer: z
    .object({ id: optionalText, site: optionalText })
    .nullable()
    .optional(),
  streamingEpisodes: z
    .array(z.object({ thumbnail: optionalText }).nullable())
    .nullable()
    .optional(),
  characters: z
    .object({
      edges: z
        .array(
          z
            .object({
              node: anilistPersonSchema.nullable().optional(),
              voiceActors: z
                .array(anilistPersonSchema.nullable())
                .nullable()
                .optional(),
            })
            .nullable(),
        )
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

const anilistEnvelopeSchema = z.object({
  data: z
    .object({ Media: anilistDetailsSchema.nullable().optional() })
    .nullable()
    .optional(),
});

function cleanText(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

function positive(value: number | null | undefined): number | null {
  return typeof value === 'number' && value > 0 ? value : null;
}

function compactNames(
  values: ({ name?: string | null } | null | undefined)[],
): string[] {
  const names = values
    .map((value) => cleanText(value?.name))
    .filter((name): name is string => name !== null);
  return [...new Set(names)];
}

function tmdbImage(path: string | null | undefined, size: string) {
  const trimmed = cleanText(path);
  return trimmed ? `${TMDB_IMAGE_ROOT}/${size}${trimmed}` : null;
}

function pickTmdbTrailer(raw: TmdbDetails, locale: Locale): string | null {
  const ranked = (raw.videos?.results ?? [])
    .filter(
      (video) =>
        video.site === 'YouTube' &&
        (video.type === 'Trailer' || video.type === 'Teaser') &&
        YOUTUBE_ID_PATTERN.test(video.key ?? ''),
    )
    .map((video) => ({
      key: video.key as string,
      rank:
        (video.type === 'Trailer' ? 4 : 0) +
        (video.iso_639_1 === locale ? 2 : 0) +
        (video.official ? 1 : 0),
    }))
    .sort((a, b) => b.rank - a.rank);

  return ranked[0]?.key ?? null;
}

/** TMDB often has no pt-PT synopsis: fall back to any Portuguese, then English. */
function pickTmdbOverview(
  raw: TmdbDetails,
  locale: Locale,
): Pick<MediaDetailsDTO, 'overview' | 'overviewLanguage'> {
  const primary = cleanText(raw.overview);
  if (primary) {
    return { overview: primary, overviewLanguage: locale };
  }

  const translations = raw.translations?.translations ?? [];
  const languages: Locale[] = locale === 'pt' ? ['pt', 'en'] : ['en'];

  for (const language of languages) {
    for (const translation of translations) {
      const overview = cleanText(translation.data?.overview);
      if (translation.iso_639_1 === language && overview) {
        return { overview, overviewLanguage: language };
      }
    }
  }

  return { overview: null, overviewLanguage: null };
}

/**
 * `episode_run_time` is usually empty on TMDB and the latest episode is often a
 * long finale, so prefer the median of the first season.
 */
function pickEpisodeRuntime(raw: TmdbDetails): number | null {
  const runtimes = (raw['season/1']?.episodes ?? [])
    .flatMap((episode) => positive(episode.runtime) ?? [])
    .sort((a, b) => a - b);

  return (
    runtimes[Math.floor(runtimes.length / 2)] ??
    positive(raw.episode_run_time?.[0]) ??
    positive(raw.last_episode_to_air?.runtime)
  );
}

async function fetchTmdbDetails(
  type: 'movie' | 'tv',
  externalId: string,
  locale: Locale,
): Promise<MediaDetailsDTO | null> {
  const url = new URL(`${TMDB_API_BASE_URL}/${type}/${externalId}`);
  const creditsKey = type === 'movie' ? 'credits' : 'aggregate_credits';
  url.searchParams.set('language', locale === 'pt' ? 'pt-PT' : 'en-US');
  url.searchParams.set(
    'append_to_response',
    `${creditsKey},videos,images,translations${type === 'tv' ? ',season/1' : ''}`,
  );
  url.searchParams.set('include_image_language', 'null,en');
  url.searchParams.set('include_video_language', 'pt,en,null');

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (!applyTmdbAuth(url, headers)) {
    throw new Error('TMDB credentials are not configured.');
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers,
    signal: buildTmdbSignal(),
  });

  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`TMDB request failed with HTTP ${response.status}.`);
  }

  const raw = tmdbDetailsSchema.parse(await response.json());
  const title = cleanText(type === 'movie' ? raw.title : raw.name);
  if (!title || raw.adult) {
    return null;
  }

  const originalTitle = cleanText(
    type === 'movie' ? raw.original_title : raw.original_name,
  );

  const cast =
    type === 'movie'
      ? (raw.credits?.cast ?? []).map((person) => ({
          name: cleanText(person.name),
          character: cleanText(person.character),
          imageUrl: tmdbImage(person.profile_path, 'w185'),
        }))
      : (raw.aggregate_credits?.cast ?? []).map((person) => ({
          name: cleanText(person.name),
          character: cleanText(person.roles?.[0]?.character),
          imageUrl: tmdbImage(person.profile_path, 'w185'),
        }));

  return {
    externalId,
    source: 'tmdb',
    type,
    title,
    originalTitle: originalTitle === title ? null : originalTitle,
    releaseYear: extractReleaseYear(
      type === 'movie' ? raw.release_date : raw.first_air_date,
    ),
    runtimeMinutes:
      type === 'movie' ? positive(raw.runtime) : pickEpisodeRuntime(raw),
    seasonCount: type === 'tv' ? positive(raw.number_of_seasons) : null,
    episodeCount: type === 'tv' ? positive(raw.number_of_episodes) : null,
    score: positive(raw.vote_average),
    genres: compactNames(raw.genres ?? []),
    ...pickTmdbOverview(raw, locale),
    posterUrl: tmdbImage(raw.poster_path, 'w500'),
    backdropUrl: tmdbImage(raw.backdrop_path, 'w1280'),
    trailerYoutubeId: pickTmdbTrailer(raw, locale),
    credits:
      type === 'movie'
        ? compactNames(
            (raw.credits?.crew ?? []).filter(
              (member) => member.job === 'Director',
            ),
          )
        : compactNames(raw.created_by ?? []),
    cast: cast
      .flatMap((person) =>
        person.name
          ? [{ ...person, name: person.name, voiceActor: null }]
          : [],
      )
      .slice(0, CAST_LIMIT),
    images: (raw.images?.backdrops ?? [])
      .flatMap((image) => tmdbImage(image.file_path, 'w780') ?? [])
      .slice(0, IMAGE_LIMIT),
  };
}

async function fetchAnimeDetails(
  externalId: string,
): Promise<MediaDetailsDTO | null> {
  const response = await fetch(ANILIST_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query: ANIME_DETAILS_QUERY,
      variables: { id: Number(externalId) },
    }),
    signal: buildAniListSignal(),
  });

  // AniList answers an unknown id with HTTP 404 and a GraphQL error.
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`AniList request failed with HTTP ${response.status}.`);
  }

  const media = anilistEnvelopeSchema.parse(await response.json()).data?.Media;
  if (!media || media.isAdult) {
    return null;
  }

  const english = cleanText(media.title?.english);
  const romaji = cleanText(media.title?.romaji);
  const nativeTitle = cleanText(media.title?.native);
  const title = english ?? romaji ?? nativeTitle;
  if (!title) {
    return null;
  }

  const overview = sanitizeDescription(media.description);
  const banner = cleanText(media.bannerImage);
  const thumbnails = (media.streamingEpisodes ?? []).flatMap(
    (episode) => cleanText(episode?.thumbnail) ?? [],
  );
  const trailerId =
    media.trailer?.site === 'youtube' ? (media.trailer.id ?? '') : '';

  return {
    externalId,
    source: 'anilist',
    type: 'anime',
    title,
    originalTitle:
      [romaji, nativeTitle].find(
        (candidate) => candidate !== null && candidate !== title,
      ) ?? null,
    releaseYear: media.seasonYear ?? media.startDate?.year ?? null,
    runtimeMinutes: positive(media.duration),
    seasonCount: null,
    episodeCount: positive(media.episodes),
    score: media.averageScore ? media.averageScore / 10 : null,
    genres: (media.genres ?? []).flatMap((genre) => genre ?? []),
    overview,
    overviewLanguage: overview ? 'en' : null,
    posterUrl:
      cleanText(media.coverImage?.extraLarge) ??
      cleanText(media.coverImage?.large),
    backdropUrl: banner,
    trailerYoutubeId: YOUTUBE_ID_PATTERN.test(trailerId) ? trailerId : null,
    credits: compactNames(media.studios?.nodes ?? []),
    cast: (media.characters?.edges ?? []).flatMap((edge) => {
      const name = cleanText(edge?.node?.name?.full);
      if (!name) {
        return [];
      }

      const voice = edge?.voiceActors?.find((actor) => actor?.name?.full);
      const voiceName = cleanText(voice?.name?.full);

      return [
        {
          name,
          imageUrl: cleanText(edge?.node?.image?.large),
          character: null,
          voiceActor: voiceName
            ? { name: voiceName, imageUrl: cleanText(voice?.image?.large) }
            : null,
        },
      ];
    }),
    images: [...(banner ? [banner] : []), ...thumbnails].slice(0, IMAGE_LIMIT),
  };
}

/**
 * Full public details of one title. Resolves to `null` when the title does not
 * exist (or is adult-only) and throws when the upstream provider fails.
 */
export async function fetchMediaDetails(
  type: MediaType,
  externalId: string,
  locale: Locale,
): Promise<MediaDetailsDTO | null> {
  return type === 'anime'
    ? fetchAnimeDetails(externalId)
    : fetchTmdbDetails(type, externalId, locale);
}
