import type { NextRequest } from 'next/server';
import { formatZodError, jsonError, jsonOk } from '@/lib/api-response';
import { EntryValidationError } from '@/lib/entries/entries.service';
import {
  getPublicUserProfile,
  UserNotFoundError,
} from '@/lib/users/profile.service';
import {
  publicProfileQuerySchema,
  usernameParamSchema,
} from '@/lib/validation/users';

const PUBLIC_PROFILE_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
};

interface RouteContext {
  params: Promise<{ username: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const rawParams = await context.params;

  const parsedUsername = usernameParamSchema.safeParse(rawParams.username);
  if (!parsedUsername.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Username inválido.',
      formatZodError(parsedUsername.error),
    );
  }

  const { searchParams } = request.nextUrl;
  const parsedQuery = publicProfileQuerySchema.safeParse({
    status: searchParams.get('status'),
    type: searchParams.get('type'),
    sort: searchParams.get('sort'),
    order: searchParams.get('order'),
    limit: searchParams.get('limit'),
    cursor: searchParams.get('cursor'),
  });

  if (!parsedQuery.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Parâmetros de listagem inválidos.',
      formatZodError(parsedQuery.error),
    );
  }

  try {
    const payload = await getPublicUserProfile(
      parsedUsername.data,
      parsedQuery.data,
    );

    return jsonOk(payload, {
      status: 200,
      headers: PUBLIC_PROFILE_CACHE_HEADERS,
    });
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      return jsonError(404, 'NOT_FOUND', error.message);
    }

    if (error instanceof EntryValidationError) {
      return jsonError(400, 'VALIDATION_ERROR', error.message, error.details);
    }

    console.error(
      '[GET /api/users/[username]] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao carregar o perfil público.',
    );
  }
}
