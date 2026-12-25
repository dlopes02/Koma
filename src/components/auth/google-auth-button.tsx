'use client';

import { useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { authClient } from '@/lib/auth-client';

interface GoogleAuthButtonProps {
  disabled?: boolean;
  onError: (message: string) => void;
}

function extractSocialErrorMessage(
  error: { message?: string | undefined } & Record<string, unknown>,
  fallback: string,
): string {
  if (typeof error.message === 'string' && error.message.trim().length > 0) {
    return error.message;
  }

  const nested = error.error;
  if (
    nested &&
    typeof nested === 'object' &&
    'message' in nested &&
    typeof nested.message === 'string' &&
    nested.message.trim().length > 0
  ) {
    return nested.message;
  }

  return fallback;
}

export function GoogleAuthButton({
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);

  async function handleGoogleSignIn() {
    if (isLoading || disabled) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/library',
        errorCallbackURL: '/login?oauth_error=1',
      });

      if (result?.error) {
        onError(
          extractSocialErrorMessage(result.error, t.auth.google.genericError),
        );
        setIsLoading(false);
      }
    } catch {
      onError(t.auth.google.genericError);
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        disabled={disabled || isLoading}
        onClick={() => void handleGoogleSignIn()}
        className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
        >
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29a11.996 11.996 0 0 0 0 10.76l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
        <span>
          {isLoading
            ? t.auth.google.redirecting
            : t.auth.google.continueButton}
        </span>
      </button>

      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-line" aria-hidden="true" />
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          {t.auth.google.divider}
        </span>
        <div className="h-px flex-1 bg-line" aria-hidden="true" />
      </div>
    </div>
  );
}
