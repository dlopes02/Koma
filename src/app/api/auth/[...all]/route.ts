import { toNextJsHandler } from 'better-auth/next-js';
import { jsonError } from '@/lib/api-response';
import { auth } from '@/lib/auth';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import {
  isTurnstileEnabled,
  verifyTurnstileToken,
} from '@/lib/security/turnstile';

const handler = toNextJsHandler(auth);

const RATE_LIMITED_AUTH_ACTIONS = new Set([
  '/api/auth/sign-in/email',
  '/api/auth/sign-in/social',
  '/api/auth/sign-up/email',
  '/api/auth/request-password-reset',
  '/api/auth/forget-password',
  '/api/auth/reset-password',
  '/api/auth/change-password',
  '/api/auth/delete-user',
]);

const TURNSTILE_PROTECTED_AUTH_ACTIONS = new Set([
  '/api/auth/sign-in/email',
  '/api/auth/sign-up/email',
  '/api/auth/request-password-reset',
  '/api/auth/forget-password',
]);

function normalizePathname(rawUrl: string): string {
  try {
    return new URL(rawUrl).pathname.replace(/\/+$/, '') || '/';
  } catch {
    return '/';
  }
}

export const GET = handler.GET;

export async function POST(request: Request): Promise<Response> {
  const pathname = normalizePathname(request.url);
  const clientIp = getClientIp(request.headers);

  if (RATE_LIMITED_AUTH_ACTIONS.has(pathname)) {
    const rateLimit = checkRateLimit(
      `auth:${clientIp}`,
      RATE_LIMIT_PRESETS.auth,
    );
    if (!rateLimit.allowed) {
      return rateLimitExceededResponse(rateLimit);
    }
  }

  if (
    TURNSTILE_PROTECTED_AUTH_ACTIONS.has(pathname) &&
    isTurnstileEnabled()
  ) {
    const token = request.headers.get('x-turnstile-token');
    const verification = await verifyTurnstileToken(token, clientIp);

    if (!verification.success) {
      return jsonError(
        400,
        'VALIDATION_ERROR',
        'Verificação de segurança Turnstile inválida ou em falta.',
      );
    }
  }

  return handler.POST(request);
}
