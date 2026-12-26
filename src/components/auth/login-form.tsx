'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { CinemaReveal } from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import { authClient } from '@/lib/auth-client';
import type { ShowcaseMediaMap } from '@/lib/showcase/showcase-media';
import { AuthVisualPanel } from './auth-visual-panel';
import { GoogleAuthButton } from './google-auth-button';
import { PasswordInput } from './password-input';
import {
  isTurnstileClientEnabled,
  TurnstileWidget,
} from './turnstile-widget';

function subscribeNoop() {
  return () => {};
}

function readOAuthErrorQueryFlag(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return new URLSearchParams(window.location.search).get('oauth_error') === '1';
}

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

interface LoginFormProps {
  showcaseMedia?: ShowcaseMediaMap;
  googleAuthEnabled?: boolean;
}

export function LoginForm({
  showcaseMedia,
  googleAuthEnabled = false,
}: LoginFormProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [oauthErrorDismissed, setOauthErrorDismissed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasOAuthQueryError = useSyncExternalStore(
    subscribeNoop,
    readOAuthErrorQueryFlag,
    () => false,
  );

  const displayedError =
    errorMessage ??
    (hasOAuthQueryError && !oauthErrorDismissed
      ? t.auth.google.genericError
      : null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setOauthErrorDismissed(true);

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
    <div className="grid min-h-screen w-full min-w-0 flex-1 overflow-x-clip bg-canvas text-ink lg:grid-cols-12">
      <AuthVisualPanel showcaseMedia={showcaseMedia} />

      <div className="flex min-w-0 flex-col justify-between px-4 py-5 sm:px-8 lg:col-span-6 xl:col-span-5 xl:px-14">
        <div className="flex h-14 min-w-0 items-center justify-between gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold leading-none text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated sm:gap-2 sm:px-3.5"
          >
            <span aria-hidden="true" className="shrink-0">
              ←
            </span>
            <span className="truncate">{t.auth.backHome}</span>
          </Link>
          <ThemeLocaleControls compact />
        </div>

        <CinemaReveal
          immediate
          y={14}
          className="mx-auto my-8 w-full min-w-0 max-w-md"
        >
          <div className="velvet-surface min-w-0 space-y-6 rounded-3xl border-line-strong p-5 sm:p-7 dark:border-line">
            <div className="space-y-2">
              <Link
                href="/"
                aria-label="Koma"
                className="group inline-flex h-9 items-center lg:hidden"
              >
                <KomaLogo variant="full" size="sm" />
              </Link>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-bright">
                {t.auth.login.eyebrow}
              </p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t.auth.login.title}
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t.auth.login.subtitle}
              </p>
            </div>

            {googleAuthEnabled ? (
              <GoogleAuthButton
                disabled={isSubmitting}
                onError={(message) => {
                  setOauthErrorDismissed(true);
                  setErrorMessage(message);
                }}
              />
            ) : null}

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
                  className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none dark:bg-canvas/75"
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
                    className="text-xs font-semibold text-accent-bright transition hover:underline"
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

              {displayedError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                >
                  {displayedError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? t.auth.login.submitting : t.auth.login.submit}
              </button>
            </form>

            <p className="text-center text-xs text-ink-secondary">
              {t.auth.login.noAccount}{' '}
              <Link
                href="/register"
                className="font-semibold text-accent-bright transition hover:underline"
              >
                {t.auth.login.createAccountLink}
              </Link>
            </p>
          </div>
        </CinemaReveal>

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
