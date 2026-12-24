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

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
}
