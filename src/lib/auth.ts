import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { cache } from 'react';
import { db } from '@/db';
import { accounts, sessions, users, verifications } from '@/db/schema';

const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 30;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]+$/;

export interface AuthSessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface AuthSession {
  user: AuthSessionUser;
  session: {
    id: string;
    expiresAt: Date;
  };
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    fields: {
      image: 'avatarUrl',
    },
    additionalFields: {
      username: {
        type: 'string',
        required: true,
        unique: true,
        input: true,
      },
    },
  },
  advanced: {
    database: {
      generateId: 'uuid',
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const rawUsername =
            typeof user.username === 'string' ? user.username : '';
          const username = rawUsername.trim();

          if (
            username.length < USERNAME_MIN_LENGTH ||
            username.length > USERNAME_MAX_LENGTH ||
            !USERNAME_REGEX.test(username)
          ) {
            throw new APIError('BAD_REQUEST', {
              message:
                'O username deve ter entre 3 e 30 caracteres e conter apenas letras, números, "_" ou "-".',
            });
          }

          const existing = await db
            .select({ id: users.id })
            .from(users)
            .where(sql`lower(${users.username}) = lower(${username})`)
            .limit(1);

          if (existing.length > 0) {
            throw new APIError('CONFLICT', {
              message: 'Este username já está em uso.',
            });
          }

          return {
            data: {
              ...user,
              username,
            },
          };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

async function resolveSessionFromHeaders(
  headersList: Headers,
): Promise<AuthSession | null> {
  try {
    const result = await auth.api.getSession({
      headers: headersList,
    });

    if (!result?.session || !result.user) {
      return null;
    }

    const { user, session } = result;
    const username = typeof user.username === 'string' ? user.username : '';

    if (!user.id || !username) {
      return null;
    }

    return {
      user: {
        id: user.id,
        username,
        name: user.name,
        email: user.email,
        avatarUrl: user.image ?? null,
      },
      session: {
        id: session.id,
        expiresAt: new Date(session.expiresAt),
      },
    };
  } catch {
    return null;
  }
}

const getCachedRequestSession = cache(async (): Promise<AuthSession | null> => {
  try {
    const requestHeaders = await headers();
    return await resolveSessionFromHeaders(requestHeaders);
  } catch {
    return null;
  }
});

export async function getSessionFromHeaders(
  headersList?: Headers,
): Promise<AuthSession | null> {
  if (headersList !== undefined) {
    return resolveSessionFromHeaders(headersList);
  }

  return getCachedRequestSession();
}
