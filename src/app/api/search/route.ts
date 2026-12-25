import type { NextRequest } from 'next/server';
import { UpstreamSearchError } from '@/lib/adapters/types';
import { unifiedSearch } from '@/lib/adapters/unified-search';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import { searchQuerySchema } from '@/lib/validation/search';

const CACHE_CONTROL_HEALTHY =
  'public, s-maxage=60, stale-while-revalidate=120';
const CACHE_CONTROL_DEGRADED = 'no-store';

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request.headers);
  const rateLimit = checkRateLimit(
    `search:${clientIp}`,
    RATE_LIMIT_PRESETS.search,
  );
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { searchParams } = request.nextUrl;

  const parsed = searchQuerySchema.safeParse({
    q: searchParams.get('q'),
    type: searchParams.get('type'),
    limit: searchParams.get('limit'),
  });

  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Parâmetros de pesquisa inválidos.',
      formatZodError(parsed.error),
    );
  }

  try {
    const result = await unifiedSearch(parsed.data, {
      signal: request.signal,
    });

    const isDegraded =
      result.meta.sources.tmdb === 'error' ||
      result.meta.sources.anilist === 'error';

    return jsonOk(result, {
      status: 200,
      headers: {
        'Cache-Control': isDegraded
          ? CACHE_CONTROL_DEGRADED
          : CACHE_CONTROL_HEALTHY,
      },
    });
  } catch (error) {
    if (error instanceof UpstreamSearchError) {
      return jsonError(
        502,
        'UPSTREAM_ERROR',
        'Não foi possível obter resultados dos serviços de pesquisa externos.',
      );
    }

    console.error(
      '[GET /api/search] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );

    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao processar a pesquisa.',
    );
  }
}
