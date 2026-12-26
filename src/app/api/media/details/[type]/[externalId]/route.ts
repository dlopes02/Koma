import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { getCachedMediaDetails } from '@/lib/media/media-details.service';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';

const requestSchema = z.object({
  type: z.enum(['movie', 'tv', 'anime']),
  externalId: z.string().regex(/^[1-9]\d{0,11}$/),
  lang: z.enum(['pt', 'en']).default('pt'),
});

const CACHE_CONTROL_OK =
  'public, s-maxage=86400, stale-while-revalidate=604800';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ type: string; externalId: string }> },
) {
  const clientIp = getClientIp(request.headers);
  const rateLimit = checkRateLimit(
    `media-details:${clientIp}`,
    RATE_LIMIT_PRESETS.search,
  );
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { type, externalId } = await context.params;
  const parsed = requestSchema.safeParse({
    type,
    externalId,
    lang: request.nextUrl.searchParams.get('lang') ?? undefined,
  });

  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Pedido de detalhes inválido.',
      formatZodError(parsed.error),
    );
  }

  try {
    const details = await getCachedMediaDetails(
      parsed.data.type,
      parsed.data.externalId,
      parsed.data.lang,
    );

    if (!details) {
      return jsonError(404, 'NOT_FOUND', 'Título não encontrado.');
    }

    return jsonOk(details, {
      status: 200,
      headers: { 'Cache-Control': CACHE_CONTROL_OK },
    });
  } catch (error) {
    console.error(
      '[GET /api/media/details/[type]/[externalId]] Upstream error:',
      error instanceof Error ? error.name : 'UnknownError',
    );

    return jsonError(
      502,
      'UPSTREAM_ERROR',
      'Não foi possível obter os detalhes deste título.',
    );
  }
}
