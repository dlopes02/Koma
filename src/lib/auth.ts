import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { cache } from 'react';
import { db } from '@/db';
import { accounts, sessions, users, verifications } from '@/db/schema';
import { sendPasswordResetEmail } from '@/lib/email/resend';

const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 30;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]+$/;

function normalizeOrigin(rawValue: string | undefined): string | null {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

function resolveTrustedOrigins(): string[] {
  const origins = new Set<string>();
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  for (const candidate of candidates) {
    const origin = normalizeOrigin(candidate);
    if (origin) {
      origins.add(origin);
    }
  }

  if (process.env.NODE_ENV !== 'production' || origins.size === 0) {
    origins.add('http://localhost:3000');
  }

  return Array.from(origins);
}

export interface AuthSessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
}

export interface AuthSession {
  user: AuthSessionUser;
  session: {
    id: string;
    expiresAt: Date;
  };
}

export const auth = betterAuth({
  trustedOrigins: resolveTrustedOrigins(),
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
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl: url,
        });
      } catch (error) {
        console.error(
          '[BetterAuth sendResetPassword] Unexpected error:',
          error instanceof Error ? error.name : 'UnknownError',
        );
      }
    },
  },
  user: {
    fields: {
      image: 'avatarUrl',
    },
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      username: {
        type: 'string',
        required: true,
        unique: true,
        input: true,
      },
      bio: {
        type: 'string',
        required: false,
        input: false,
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
    const bio = typeof user.bio === 'string' ? user.bio : null;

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
        bio,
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
