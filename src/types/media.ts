export type MediaSource = 'tmdb' | 'anilist';

export type MediaType = 'movie' | 'tv' | 'anime';

export type EntryStatus = 'watching' | 'completed' | 'planned' | 'dropped';

export interface UnifiedMediaItem {
  externalId: string;
  source: MediaSource;
  type: MediaType;
  title: string;
  originalTitle: string | null;
  posterUrl: string | null;
  releaseYear: number | null;
  totalEpisodes: number | null;
  overview: string | null;
}

export interface TvSeasonDTO {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airYear: number | null;
}

export interface TvSeasonsResponse {
  externalId: string;
  totalEpisodes: number | null;
  seasons: TvSeasonDTO[];
}

export interface MediaPersonDTO {
  name: string;
  imageUrl: string | null;
}

export interface MediaCastMemberDTO extends MediaPersonDTO {
  /** Character played by a live-action actor (movies and TV only). */
  character: string | null;
  /** Japanese voice actor of an anime character. */
  voiceActor: MediaPersonDTO | null;
}

export interface MediaDetailsDTO {
  externalId: string;
  source: MediaSource;
  type: MediaType;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  /** Movie length, or typical episode length for TV and anime. */
  runtimeMinutes: number | null;
  seasonCount: number | null;
  episodeCount: number | null;
  /** Average audience score on a 0–10 scale. */
  score: number | null;
  genres: string[];
  overview: string | null;
  overviewLanguage: 'pt' | 'en' | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  trailerYoutubeId: string | null;
  /** Director (movie), creators (TV) or main studios (anime). */
  credits: string[];
  cast: MediaCastMemberDTO[];
  images: string[];
}

export interface UserEntryMediaDTO {
  id: string;
  externalId: string;
  source: MediaSource;
  type: MediaType;
  title: string;
  posterUrl: string | null;
  releaseYear: number | null;
  totalEpisodes: number | null;
}

export interface UserEntryDTO {
  id: string;
  status: EntryStatus;
  progress: number;
  score: number | null;
  review: string | null;
  /** ISO-8601 timestamp string */
  updatedAt: string;
  media: UserEntryMediaDTO;
}

export interface PublicUserProfileDTO {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  /** ISO-8601 timestamp string */
  createdAt: string;
}

export interface ScoreDistributionItem {
  score: number;
  count: number;
}

export interface UserProfileStatsDTO {
  totalEntries: number;
  totalEpisodesWatched: number;
  averageScore: number | null;
  ratedCount: number;
  scoreSum: number;
  byStatus: Record<EntryStatus, number>;
  byType: Record<MediaType, number>;
  scoreDistribution: ScoreDistributionItem[];
}

export interface PublicProfileResponse {
  profile: PublicUserProfileDTO;
  stats: UserProfileStatsDTO;
  highlights: UserEntryDTO[];
  entries: {
    items: UserEntryDTO[];
    nextCursor: string | null;
  };
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'UPSTREAM_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
}
