import { z } from 'zod';

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 4000;

const turnstileSiteverifyResponseSchema = z.object({
  success: z.boolean(),
  'error-codes': z.array(z.string()).optional(),
});

export interface TurnstileVerificationResult {
  success: boolean;
  errorCodes?: string[];
}

export function isTurnstileEnabled(): boolean {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  return Boolean(secretKey && siteKey);
}

export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string,
): Promise<TurnstileVerificationResult> {
  if (!isTurnstileEnabled()) {
    return { success: true };
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return { success: true };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return {
      success: false,
      errorCodes: ['missing-input-response'],
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, TURNSTILE_TIMEOUT_MS);

  try {
    const formBody = new URLSearchParams({
      secret: secretKey,
      response: trimmedToken,
    });

    if (remoteIp && remoteIp !== 'unknown') {
      formBody.set('remoteip', remoteIp);
    }

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formBody.toString(),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        success: false,
        errorCodes: [`http-${response.status}`],
      };
    }

    const rawJson: unknown = await response.json();
    const parsed = turnstileSiteverifyResponseSchema.safeParse(rawJson);

    if (!parsed.success) {
      return {
        success: false,
        errorCodes: ['invalid-siteverify-payload'],
      };
    }

    return {
      success: parsed.data.success,
      ...(parsed.data['error-codes']
        ? { errorCodes: parsed.data['error-codes'] }
        : {}),
    };
  } catch {
    return {
      success: false,
      errorCodes: ['turnstile-request-failed'],
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
