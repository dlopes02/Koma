import { afterEach, describe, expect, it, vi } from 'vitest';
import { isTurnstileEnabled, verifyTurnstileToken } from '../turnstile';

describe('turnstile', () => {
  const originalSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const originalSecretKey = process.env.TURNSTILE_SECRET_KEY;

  afterEach(() => {
    if (originalSiteKey === undefined) {
      delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    } else {
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = originalSiteKey;
    }

    if (originalSecretKey === undefined) {
      delete process.env.TURNSTILE_SECRET_KEY;
    } else {
      process.env.TURNSTILE_SECRET_KEY = originalSecretKey;
    }

    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('bypasses verification gracefully when Turnstile keys are not configured', async () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SECRET_KEY;

    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    expect(isTurnstileEnabled()).toBe(false);
    await expect(verifyTurnstileToken(null)).resolves.toEqual({
      success: true,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects missing or blank token immediately when Turnstile is enabled', async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key-123';
    process.env.TURNSTILE_SECRET_KEY = 'secret-key-456';

    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    expect(isTurnstileEnabled()).toBe(true);
    await expect(verifyTurnstileToken('   ')).resolves.toEqual({
      success: false,
      errorCodes: ['missing-input-response'],
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('verifies token successfully against Cloudflare siteverify endpoint', async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key-123';
    process.env.TURNSTILE_SECRET_KEY = 'secret-key-456';

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await verifyTurnstileToken('cf-token-abc', '203.0.113.7');

    expect(result).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    );
    expect(init.method).toBe('POST');
    const params = new URLSearchParams(String(init.body));
    expect(params.get('secret')).toBe('secret-key-456');
    expect(params.get('response')).toBe('cf-token-abc');
    expect(params.get('remoteip')).toBe('203.0.113.7');
  });

  it('returns failure and errorCodes when Cloudflare rejects token or network fails', async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key-123';
    process.env.TURNSTILE_SECRET_KEY = 'secret-key-456';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            'error-codes': ['invalid-input-response'],
          }),
          { status: 200 },
        ),
      )
      .mockRejectedValueOnce(new Error('network timeout'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(verifyTurnstileToken('bad-token')).resolves.toEqual({
      success: false,
      errorCodes: ['invalid-input-response'],
    });

    await expect(verifyTurnstileToken('timeout-token')).resolves.toEqual({
      success: false,
      errorCodes: ['turnstile-request-failed'],
    });
  });
});
