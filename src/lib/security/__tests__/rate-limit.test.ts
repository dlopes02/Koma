import { beforeEach, describe, expect, it } from 'vitest';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
  resetRateLimitStore,
} from '../rate-limit';

describe('rate-limit', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('extracts client IP from x-forwarded-for, falls back to x-real-ip, then unknown', () => {
    expect(
      getClientIp(
        new Headers({
          'x-forwarded-for': '203.0.113.10, 10.0.0.1',
          'x-real-ip': '198.51.100.2',
        }),
      ),
    ).toBe('203.0.113.10');

    expect(
      getClientIp(
        new Headers({
          'x-real-ip': ' 198.51.100.2 ',
        }),
      ),
    ).toBe('198.51.100.2');

    expect(getClientIp(new Headers())).toBe('unknown');
  });

  it('allows requests up to limit and blocks subsequent requests with retryAfterSeconds', async () => {
    const baseNow = 1_700_000_000_000;
    const options = { limit: 3, windowMs: 60_000 };

    const r1 = checkRateLimit('test:ip-1', options, baseNow);
    const r2 = checkRateLimit('test:ip-1', options, baseNow + 1_000);
    const r3 = checkRateLimit('test:ip-1', options, baseNow + 2_000);
    const blocked = checkRateLimit('test:ip-1', options, baseNow + 15_000);

    expect(r1).toMatchObject({ allowed: true, remaining: 2, retryAfterSeconds: 0 });
    expect(r2).toMatchObject({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(r3).toMatchObject({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(45);

    const response = rateLimitExceededResponse(blocked);
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(response.headers.get('Retry-After')).toBe('45');
    expect(response.headers.get('X-RateLimit-Limit')).toBe('3');
    expect(response.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(response.headers.get('X-RateLimit-Reset')).toBe(
      String(Math.ceil(blocked.resetAt / 1000)),
    );
  });

  it('releases capacity once the sliding window expires and isolates distinct keys', () => {
    const baseNow = 1_700_000_000_000;
    const options = { limit: 2, windowMs: 10_000 };

    expect(checkRateLimit('user:a', options, baseNow).allowed).toBe(true);
    expect(checkRateLimit('user:a', options, baseNow + 3_000).allowed).toBe(true);
    expect(checkRateLimit('user:a', options, baseNow + 4_000).allowed).toBe(false);

    // Independent key is unaffected
    expect(checkRateLimit('user:b', options, baseNow + 4_000).allowed).toBe(true);

    // First timestamp expires after baseNow + 10_000
    const afterPartialExpiry = checkRateLimit('user:a', options, baseNow + 10_001);
    expect(afterPartialExpiry.allowed).toBe(true);
    expect(afterPartialExpiry.remaining).toBe(0);
  });

  it('exposes the expected production presets', () => {
    expect(RATE_LIMIT_PRESETS.auth).toEqual({
      limit: 15,
      windowMs: 15 * 60 * 1000,
    });
    expect(RATE_LIMIT_PRESETS.search).toEqual({
      limit: 45,
      windowMs: 60 * 1000,
    });
    expect(RATE_LIMIT_PRESETS.mutations).toEqual({
      limit: 60,
      windowMs: 60 * 1000,
    });
    expect(RATE_LIMIT_PRESETS.export).toEqual({
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
  });
});
