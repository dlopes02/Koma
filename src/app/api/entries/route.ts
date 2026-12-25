import type { NextRequest } from 'next/server';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  createUserEntry,
  EntryConflictError,
  EntryValidationError,
  listUserEntries,
} from '@/lib/entries/entries.service';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import {
  createEntrySchema,
  listEntriesQuerySchema,
} from '@/lib/validation/entries';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function GET(request: NextRequest) {
  const session = await getSessionFromHeaders(request.headers);
  if (!session) {
    return jsonError(401, 'UNAUTHORIZED', 'Autenticação necessária.');
  }

  const { searchParams } = request.nextUrl;
  const parsed = listEntriesQuerySchema.safeParse({
    status: searchParams.get('status'),
    type: searchParams.get('type'),
    sort: searchParams.get('sort'),
    order: searchParams.get('order'),
    limit: searchParams.get('limit'),
    cursor: searchParams.get('cursor'),
  });

  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Parâmetros de listagem inválidos.',
      formatZodError(parsed.error),
    );
  }

  try {
    const result = await listUserEntries(session.user.id, parsed.data);
    return jsonOk(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof EntryValidationError) {
      return jsonError(400, 'VALIDATION_ERROR', error.message, error.details);
    }

    console.error(
      '[GET /api/entries] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao listar a biblioteca.',
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getSessionFromHeaders(request.headers);
  if (!session) {
    return jsonError(401, 'UNAUTHORIZED', 'Autenticação necessária.');
  }

  const rateLimit = checkRateLimit(
    `mutations:${session.user.id || getClientIp(request.headers)}`,
    RATE_LIMIT_PRESETS.mutations,
  );
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError(400, 'VALIDATION_ERROR', 'Corpo JSON inválido.');
  }

  const parsed = createEntrySchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Dados de entrada inválidos.',
      formatZodError(parsed.error),
    );
  }

  try {
    const created = await createUserEntry(session.user.id, parsed.data, {
      signal: request.signal,
    });

    return jsonOk(created, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof EntryValidationError) {
      return jsonError(400, 'VALIDATION_ERROR', error.message, error.details);
    }

    if (error instanceof EntryConflictError) {
      return jsonError(409, 'CONFLICT', error.message);
    }

    console.error(
      '[POST /api/entries] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao adicionar a obra à biblioteca.',
    );
  }
}
