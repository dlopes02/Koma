import { NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/types/media';

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface RateLimitBucket {
  timestamps: number[];
  expiresAt: number;
}

export const RATE_LIMIT_PRESETS = {
  auth: {
    limit: 15,
    windowMs: 15 * 60 * 1000,
  },
  search: {
    limit: 45,
    windowMs: 60 * 1000,
  },
  mutations: {
    limit: 60,
    windowMs: 60 * 1000,
  },
  export: {
    limit: 10,
    windowMs: 5 * 60 * 1000,
  },
} as const satisfies Record<string, RateLimitOptions>;

const CLEANUP_INTERVAL_MS = 60 * 1000;
const MAX_STORE_ENTRIES = 10_000;

const rateLimitStore = new Map<string, RateLimitBucket>();
let lastCleanupAt = 0;

function cleanupExpiredEntries(now: number): void {
  if (
    now - lastCleanupAt < CLEANUP_INTERVAL_MS &&
    rateLimitStore.size < MAX_STORE_ENTRIES
  ) {
    return;
  }

  lastCleanupAt = now;

  for (const [key, bucket] of rateLimitStore.entries()) {
    if (bucket.expiresAt <= now) {
      rateLimitStore.delete(key);
    }
  }

  if (rateLimitStore.size > MAX_STORE_ENTRIES) {
    const overflow = rateLimitStore.size - MAX_STORE_ENTRIES;
    let removed = 0;
    for (const key of rateLimitStore.keys()) {
      rateLimitStore.delete(key);
      removed += 1;
      if (removed >= overflow) {
        break;
      }
    }
  }
}

export function resetRateLimitStore(): void {
  rateLimitStore.clear();
  lastCleanupAt = 0;
}

export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstHop = forwardedFor.split(',')[0]?.trim();
    if (firstHop) {
      return firstHop;
    }
  }

  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }

  return 'unknown';
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  now = Date.now(),
): RateLimitResult {
  cleanupExpiredEntries(now);

  const windowStart = now - options.windowMs;
  const existing = rateLimitStore.get(key);
  const activeTimestamps = existing
    ? existing.timestamps.filter((timestamp) => timestamp > windowStart)
    : [];

  if (activeTimestamps.length >= options.limit) {
    const oldestTimestamp = activeTimestamps[0] ?? now;
    const latestTimestamp =
      activeTimestamps[activeTimestamps.length - 1] ?? now;
    const resetAt = oldestTimestamp + options.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));

    rateLimitStore.set(key, {
      timestamps: activeTimestamps,
      expiresAt: latestTimestamp + options.windowMs,
    });

    return {
      allowed: false,
      limit: options.limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  activeTimestamps.push(now);
  const oldestTimestamp = activeTimestamps[0] ?? now;
  const resetAt = oldestTimestamp + options.windowMs;
  const remaining = Math.max(0, options.limit - activeTimestamps.length);

  rateLimitStore.set(key, {
    timestamps: activeTimestamps,
    expiresAt: now + options.windowMs,
  });

  return {
    allowed: true,
    limit: options.limit,
    remaining,
    resetAt,
    retryAfterSeconds: 0,
  };
}

export function buildRateLimitHeaders(
  result: RateLimitResult,
): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.resetAt / 1000)),
  };

  if (!result.allowed) {
    headers['Retry-After'] = String(result.retryAfterSeconds);
  }

  return headers;
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
  message = 'Demasiados pedidos. Aguarda um momento antes de tentar novamente.',
): NextResponse<ApiErrorResponse> {
  const payload: ApiErrorResponse = {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message,
    },
  };

  return NextResponse.json<ApiErrorResponse>(payload, {
    status: 429,
    headers: {
      'Cache-Control': 'no-store',
      ...buildRateLimitHeaders(result),
    },
  });
}
