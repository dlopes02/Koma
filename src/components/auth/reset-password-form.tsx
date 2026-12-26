'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { CinemaReveal } from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import { authClient } from '@/lib/auth-client';
import type { ShowcaseMediaMap } from '@/lib/showcase/showcase-media';
import { AuthVisualPanel } from './auth-visual-panel';
import { PasswordInput } from './password-input';

interface ResetPasswordFormProps {
  showcaseMedia?: ShowcaseMediaMap;
}

export function ResetPasswordForm({ showcaseMedia }: ResetPasswordFormProps) {
  const searchParams = useSearchParams();
  const { t } = useI18n();

  const token = searchParams.get('token')?.trim() ?? '';
  const queryError = searchParams.get('error')?.trim() ?? '';
  const isInvalidTokenState = !token || queryError === 'INVALID_TOKEN';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage(t.auth.resetPassword.shortPasswordError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(t.auth.resetPassword.mismatchError);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authClient.resetPassword({
        newPassword,
        token,
      });

      if (result.error) {
        const nested = (
          result.error as { error?: { message?: string } }
        ).error;
        setErrorMessage(
          result.error.message ||
            nested?.message ||
            t.auth.resetPassword.genericError,
        );
        return;
      }

      setIsSuccess(true);
    } catch {
      setErrorMessage(t.auth.resetPassword.genericError);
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
          {isInvalidTokenState ? (
            <div className="velvet-surface space-y-5 rounded-3xl border-status-dropped/35 p-6 sm:p-7">
              <span className="inline-flex rounded-full border border-status-dropped/35 bg-status-dropped-soft px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-status-dropped">
                {t.auth.resetPassword.invalidLinkBadge}
              </span>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  {t.auth.resetPassword.invalidLinkTitle}
                </h1>
                <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  {t.auth.resetPassword.invalidLinkDescription}
                </p>
              </div>
              <Link
                href="/forgot-password"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985]"
              >
                {t.auth.resetPassword.requestNewLink}
              </Link>
            </div>
          ) : isSuccess ? (
            <div className="velvet-surface space-y-5 rounded-3xl border-status-completed/35 p-6 sm:p-7">
              <span className="inline-flex rounded-full border border-status-completed/35 bg-status-completed-soft px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-status-completed">
                {t.auth.resetPassword.successBadge}
              </span>
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  {t.auth.resetPassword.successTitle}
                </h1>
                <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  {t.auth.resetPassword.successDescription}
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985]"
              >
                {t.auth.resetPassword.goToLogin}
              </Link>
            </div>
          ) : (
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
                  {t.auth.resetPassword.eyebrow}
                </p>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  {t.auth.resetPassword.title}
                </h1>
                <p className="text-sm leading-relaxed text-ink-secondary">
                  {t.auth.resetPassword.subtitle}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                  >
                    {t.auth.resetPassword.newPasswordLabel}
                  </label>
                  <PasswordInput
                    id="reset-new-password"
                    name="newPassword"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    showStrength
                    value={newPassword}
                    onChange={setNewPassword}
                    placeholder={t.auth.resetPassword.newPasswordPlaceholder}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                  >
                    {t.auth.resetPassword.confirmPasswordLabel}
                  </label>
                  <PasswordInput
                    id="reset-confirm-password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder={t.auth.resetPassword.confirmPasswordPlaceholder}
                  />
                </div>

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
                    ? t.auth.resetPassword.submitting
                    : t.auth.resetPassword.submit}
                </button>
              </form>
            </div>
          )}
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
