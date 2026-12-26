'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { CinemaReveal } from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import { authClient } from '@/lib/auth-client';
import type { ShowcaseMediaMap } from '@/lib/showcase/showcase-media';
import { AuthVisualPanel } from './auth-visual-panel';
import {
  isTurnstileClientEnabled,
  TurnstileWidget,
} from './turnstile-widget';

interface ForgotPasswordFormProps {
  showcaseMedia?: ShowcaseMediaMap;
}

export function ForgotPasswordForm({
  showcaseMedia,
}: ForgotPasswordFormProps) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return;
    }

    if (isTurnstileClientEnabled() && !turnstileToken) {
      setErrorMessage(t.auth.turnstile.requiredError);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.requestPasswordReset({
        email: trimmedEmail,
        redirectTo: `${window.location.origin}/reset-password`,
        fetchOptions: turnstileToken
          ? {
              headers: {
                'x-turnstile-token': turnstileToken,
              },
            }
          : undefined,
      });

      if (result.error) {
        const status =
          'status' in result.error && typeof result.error.status === 'number'
            ? result.error.status
            : 0;

        if (status === 429 || status === 400) {
          const nested = (
            result.error as { error?: { message?: string } }
          ).error;
          setErrorMessage(
            result.error.message ||
              nested?.message ||
              t.auth.forgotPassword.genericError,
          );
          setTurnstileResetKey((prev) => prev + 1);
          return;
        }
      }

      // Always display generic confirmation to prevent account enumeration
      setIsSubmitted(true);
    } catch {
      setErrorMessage(t.auth.forgotPassword.genericError);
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
            href="/login"
            className="inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold leading-none text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated sm:gap-2 sm:px-3.5"
          >
            <span aria-hidden="true" className="shrink-0">
              ←
            </span>
            <span className="truncate">{t.auth.forgotPassword.backToLogin}</span>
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
                {t.auth.forgotPassword.eyebrow}
              </p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t.auth.forgotPassword.title}
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t.auth.forgotPassword.subtitle}
              </p>
            </div>

            {isSubmitted ? (
              <div className="space-y-5 rounded-2xl border border-status-completed/35 bg-canvas/75 p-5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-status-completed/35 bg-status-completed-soft text-status-completed">
                  ✓
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-lg font-bold text-ink">
                    {t.auth.forgotPassword.successTitle}
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {t.auth.forgotPassword.successDescription}
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985]"
                  >
                    {t.auth.forgotPassword.backToLogin}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setErrorMessage(null);
                      setTurnstileResetKey((prev) => prev + 1);
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated active:scale-[0.985]"
                  >
                    {t.auth.forgotPassword.sendAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                  >
                    {t.auth.forgotPassword.emailLabel}
                  </label>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t.auth.forgotPassword.emailPlaceholder}
                    className="h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:ring-2 focus:ring-accent-bright/30 focus:outline-none dark:bg-canvas/75"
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
                    ? t.auth.forgotPassword.submitting
                    : t.auth.forgotPassword.submit}
                </button>
              </form>
            )}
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
