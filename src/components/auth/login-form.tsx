'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import { authClient } from '@/lib/auth-client';
import { AuthVisualPanel } from './auth-visual-panel';
import { PasswordInput } from './password-input';
import {
  isTurnstileClientEnabled,
  TurnstileWidget,
} from './turnstile-widget';

function extractAuthClientErrorMessage(
  error: { message?: string | undefined } & Record<string, unknown>,
  fallback: string,
): string {
  if (typeof error.message === 'string' && error.message.trim().length > 0) {
    return error.message;
  }

  const nestedError = error.error;
  if (
    nestedError &&
    typeof nestedError === 'object' &&
    'message' in nestedError &&
    typeof nestedError.message === 'string' &&
    nestedError.message.trim().length > 0
  ) {
    return nestedError.message;
  }

  return fallback;
}

export function LoginForm() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setErrorMessage(t.auth.turnstile.requiredError);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        fetchOptions: turnstileToken
          ? {
              headers: {
                'x-turnstile-token': turnstileToken,
              },
            }
          : undefined,
      });

      if (result.error) {
        setErrorMessage(
          extractAuthClientErrorMessage(
            result.error,
            t.auth.login.invalidCredentials,
          ),
        );
        setTurnstileResetKey((prev) => prev + 1);
        return;
      }

      router.push('/library');
      router.refresh();
    } catch {
      setErrorMessage(t.auth.login.genericError);
      setTurnstileResetKey((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen w-full flex-1 bg-canvas text-ink lg:grid-cols-12">
      <AuthVisualPanel />

      <div className="flex flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-6 xl:col-span-5 xl:px-14">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary transition hover:text-ink"
          >
            <span aria-hidden="true">←</span>
            <span>{t.auth.backHome}</span>
          </Link>
          <ThemeLocaleControls />
        </div>

        <div className="mx-auto my-10 w-full max-w-md space-y-7">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-display text-base font-extrabold tracking-tight text-ink lg:hidden"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink">
                K
              </span>
              <span>Koma</span>
            </Link>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
              {t.auth.login.eyebrow}
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {t.auth.login.title}
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {t.auth.login.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
              >
                {t.auth.login.emailLabel}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t.auth.login.emailPlaceholder}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.auth.login.passwordLabel}
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-accent transition hover:text-accent-hover"
                >
                  {t.auth.login.forgotPasswordLink}
                </Link>
              </div>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={setPassword}
                placeholder={t.auth.login.passwordPlaceholder}
              />
            </div>

            <TurnstileWidget
              onTokenChange={setTurnstileToken}
              resetKey={turnstileResetKey}
            />

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
              >
                {errorMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t.auth.login.submitting : t.auth.login.submit}
            </button>
          </form>

          <p className="text-center text-xs text-ink-secondary">
            {t.auth.login.noAccount}{' '}
            <Link
              href="/register"
              className="font-semibold text-accent transition hover:text-accent-hover"
            >
              {t.auth.login.createAccountLink}
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[11px] text-ink-muted">
          <span className="font-mono">koma-list.vercel.app</span>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="transition hover:text-ink">
            {t.landing.footer.privacyLink}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms" className="transition hover:text-ink">
            {t.landing.footer.termsLink}
          </Link>
        </div>
      </div>
    </div>
  );
}
