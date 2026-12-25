import { eq } from 'drizzle-orm';
import type { NextRequest } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import { updateProfileSchema } from '@/lib/validation/profile';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function PATCH(request: NextRequest) {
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

  const parsed = updateProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Dados de perfil inválidos.',
      formatZodError(parsed.error),
    );
  }

  const updateValues: {
    name?: string;
    avatarUrl?: string | null;
    bio?: string | null;
    updatedAt: Date;
  } = {
    updatedAt: new Date(),
  };

  if (parsed.data.name !== undefined) {
    updateValues.name = parsed.data.name;
  }

  if (parsed.data.avatarUrl !== undefined) {
    updateValues.avatarUrl = parsed.data.avatarUrl;
  }

  if (parsed.data.bio !== undefined) {
    updateValues.bio = parsed.data.bio;
  }

  try {
    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, session.user.id))
      .returning({
        id: users.id,
        name: users.name,
        username: users.username,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
      });

    if (!updated) {
      return jsonError(404, 'NOT_FOUND', 'Utilizador não encontrado.');
    }

    return jsonOk(
      {
        id: updated.id,
        name: updated.name,
        username: updated.username,
        avatarUrl: updated.avatarUrl,
        bio: updated.bio,
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    console.error(
      '[PATCH /api/profile] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao atualizar o perfil.',
    );
  }
}
