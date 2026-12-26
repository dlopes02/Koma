'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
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

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,30}$/;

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

interface RegisterFormProps {
  showcaseMedia?: ShowcaseMediaMap;
  googleAuthEnabled?: boolean;
}

export function RegisterForm({
  showcaseMedia,
  googleAuthEnabled = false,
}: RegisterFormProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setErrorMessage(t.auth.register.invalidUsername);
      return;
    }

    if (password.length < 8) {
      setErrorMessage(t.auth.register.shortPassword);
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setErrorMessage(t.auth.turnstile.requiredError);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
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
            t.auth.register.createFailed,
          ),
        );
        setTurnstileResetKey((prev) => prev + 1);
        return;
      }

      router.push('/library');
      router.refresh();
    } catch {
      setErrorMessage(t.auth.register.genericError);
      setTurnstileResetKey((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen w-full min-w-0 flex-1 overflow-x-clip bg-canvas text-ink lg:grid-cols-12">
      <AuthVisualPanel previewHandle={username} showcaseMedia={showcaseMedia} />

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
          className="mx-auto my-6 w-full min-w-0 max-w-md"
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
                {t.auth.register.eyebrow}
              </p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t.auth.register.title}
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t.auth.register.subtitle}
              </p>
            </div>

            {googleAuthEnabled ? (
              <GoogleAuthButton
                disabled={isSubmitting}
                onError={setErrorMessage}
              />
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="name"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.auth.register.nameLabel}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t.auth.register.namePlaceholder}
                  className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none dark:bg-canvas/75"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="username"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.auth.register.usernameLabel}
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={t.auth.register.usernamePlaceholder}
                  className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 font-mono text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none dark:bg-canvas/75"
                />
                <p className="break-words text-[11px] text-ink-muted">
                  {t.auth.register.usernameHintPrefix}{' '}
                  <span className="break-all font-mono font-semibold text-ink">
                    /u/{username.trim() || 'username'}
                  </span>{' '}
                  {t.auth.register.usernameHintSuffix}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.auth.register.emailLabel}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t.auth.register.emailPlaceholder}
                  className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none dark:bg-canvas/75"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  {t.auth.register.passwordLabel}
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  showStrength
                  value={password}
                  onChange={setPassword}
                  placeholder={t.auth.register.passwordPlaceholder}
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
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? t.auth.register.submitting
                  : t.auth.register.submit}
              </button>

              <p className="text-center text-[11px] leading-relaxed text-ink-muted">
                {t.auth.legal.agreementPrefix}{' '}
                <Link
                  href="/terms"
                  className="font-medium text-ink-secondary underline decoration-line-strong underline-offset-2 transition hover:text-ink"
                >
                  {t.auth.legal.termsLink}
                </Link>{' '}
                {t.auth.legal.agreementConjunction}{' '}
                <Link
                  href="/privacy"
                  className="font-medium text-ink-secondary underline decoration-line-strong underline-offset-2 transition hover:text-ink"
                >
                  {t.auth.legal.privacyLink}
                </Link>{' '}
                {t.auth.legal.agreementSuffix}
              </p>
            </form>

            <p className="text-center text-xs text-ink-secondary">
              {t.auth.register.hasAccount}{' '}
              <Link
                href="/login"
                className="font-semibold text-accent-bright transition hover:underline"
              >
                {t.auth.register.signInLink}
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
