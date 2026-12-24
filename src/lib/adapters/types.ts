import type { MediaSource, MediaType, UnifiedMediaItem } from '@/types/media';

export interface SearchProviderOptions {
  query: string;
  type: MediaType | 'all';
  limit: number;
  signal?: AbortSignal;
}

export type ProviderStatus = 'ok' | 'error' | 'skipped';

export interface AdapterCandidateItem {
  item: UnifiedMediaItem;
  isJapaneseAnimation?: boolean;
  popularity?: number;
}

export interface MediaProviderAdapter {
  readonly source: MediaSource;
  search(options: SearchProviderOptions): Promise<AdapterCandidateItem[]>;
}

export interface UnifiedSearchResponse {
  query: string;
  items: UnifiedMediaItem[];
  meta: {
    total: number;
    sources: {
      tmdb: ProviderStatus;
      anilist: ProviderStatus;
    };
  };
}

export class UpstreamSearchError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'UpstreamSearchError';
  }
}
