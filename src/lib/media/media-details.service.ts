import { cacheLife } from 'next/cache';
import type { Locale } from '@/lib/i18n/types';
import { fetchMediaDetails } from '@/lib/media/media-details';
import type { MediaDetailsDTO, MediaType } from '@/types/media';

/** Thrown upstream failures are not cached, so the next request retries. */
export async function getCachedMediaDetails(
  type: MediaType,
  externalId: string,
  locale: Locale,
): Promise<MediaDetailsDTO | null> {
  'use cache';
  cacheLife('days');

  return fetchMediaDetails(type, externalId, locale);
}
