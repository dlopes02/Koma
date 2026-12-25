import { NextResponse, type NextRequest } from 'next/server';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  deleteUserEntry,
  EntryNotFoundError,
  EntryValidationError,
  updateUserEntry,
} from '@/lib/entries/entries.service';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import { entryIdSchema, updateEntrySchema } from '@/lib/validation/entries';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

interface EntryRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: EntryRouteContext) {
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

  const { id } = await context.params;
  const parsedId = entryIdSchema.safeParse(id);
  if (!parsedId.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'ID de entrada inválido.',
      formatZodError(parsedId.error),
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError(400, 'VALIDATION_ERROR', 'Corpo JSON inválido.');
  }

  const parsedBody = updateEntrySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Dados de atualização inválidos.',
      formatZodError(parsedBody.error),
    );
  }

  try {
    const updated = await updateUserEntry(
      session.user.id,
      parsedId.data,
      parsedBody.data,
    );

    return jsonOk(updated, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof EntryValidationError) {
      return jsonError(400, 'VALIDATION_ERROR', error.message, error.details);
    }

    if (error instanceof EntryNotFoundError) {
      return jsonError(404, 'NOT_FOUND', error.message);
    }

    console.error(
      '[PATCH /api/entries/[id]] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao atualizar a entrada.',
    );
  }
}

export async function DELETE(request: NextRequest, context: EntryRouteContext) {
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

  const { id } = await context.params;
  const parsedId = entryIdSchema.safeParse(id);
  if (!parsedId.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'ID de entrada inválido.',
      formatZodError(parsedId.error),
    );
  }

  try {
    await deleteUserEntry(session.user.id, parsedId.data);
    return new NextResponse(null, {
      status: 204,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof EntryNotFoundError) {
      return jsonError(404, 'NOT_FOUND', error.message);
    }

    console.error(
      '[DELETE /api/entries/[id]] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao remover a entrada.',
    );
  }
}
