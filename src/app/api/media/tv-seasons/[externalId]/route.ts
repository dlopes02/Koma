import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { getCachedTmdbTvSeasons } from '@/lib/media/tv-seasons.service';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import type { TvSeasonsResponse } from '@/types/media';

const externalIdSchema = z
  .string()
  .trim()
  .regex(/^\d{1,12}$/, 'O identificador externo TMDB tem de ser numérico.');

const CACHE_CONTROL_OK =
  'public, s-maxage=86400, stale-while-revalidate=604800';
const CACHE_CONTROL_FALLBACK = 'no-store';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ externalId: string }> },
) {
  const clientIp = getClientIp(request.headers);
  const rateLimit = checkRateLimit(
    `tv-seasons:${clientIp}`,
    RATE_LIMIT_PRESETS.search,
  );
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { externalId } = await context.params;
  const parsed = externalIdSchema.safeParse(externalId);

  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Identificador de série inválido.',
      formatZodError(parsed.error),
    );
  }

  try {
    const data = await getCachedTmdbTvSeasons(parsed.data);

    if (!data) {
      const fallback: TvSeasonsResponse = {
        externalId: parsed.data,
        totalEpisodes: null,
        seasons: [],
      };

      return jsonOk(fallback, {
        status: 200,
        headers: {
          'Cache-Control': CACHE_CONTROL_FALLBACK,
        },
      });
    }

    return jsonOk(data, {
      status: 200,
      headers: {
        'Cache-Control': CACHE_CONTROL_OK,
      },
    });
  } catch (error) {
    console.error(
      '[GET /api/media/tv-seasons/[externalId]] Unexpected error:',
      error instanceof Error ? error.name : 'UnknownError',
    );

    const fallback: TvSeasonsResponse = {
      externalId: parsed.data,
      totalEpisodes: null,
      seasons: [],
    };

    return jsonOk(fallback, {
      status: 200,
      headers: {
        'Cache-Control': CACHE_CONTROL_FALLBACK,
      },
    });
  }
}
