'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import { authClient } from '@/lib/auth-client';
import { AuthVisualPanel } from './auth-visual-panel';

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,30}$/;

export function RegisterForm() {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message || t.auth.register.createFailed,
        );
        return;
      }

      router.push('/library');
      router.refresh();
    } catch {
      setErrorMessage(t.auth.register.genericError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen w-full flex-1 bg-canvas text-ink lg:grid-cols-12">
      <AuthVisualPanel previewHandle={username} />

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

        <div className="mx-auto my-8 w-full max-w-md space-y-6">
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
              {t.auth.register.eyebrow}
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {t.auth.register.title}
            </h1>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {t.auth.register.subtitle}
            </p>
          </div>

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
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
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
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 font-mono text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
              />
              <p className="text-[11px] text-ink-muted">
                {t.auth.register.usernameHintPrefix}{' '}
                <span className="font-mono font-semibold text-ink">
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
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary"
              >
                {t.auth.register.passwordLabel}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t.auth.register.passwordPlaceholder}
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-accent focus:outline-none"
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
              className="h-11 w-full rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? t.auth.register.submitting
                : t.auth.register.submit}
            </button>
          </form>

          <p className="text-center text-xs text-ink-secondary">
            {t.auth.register.hasAccount}{' '}
            <Link
              href="/login"
              className="font-semibold text-accent transition hover:text-accent-hover"
            >
              {t.auth.register.signInLink}
            </Link>
          </p>
        </div>

        <p className="text-center font-mono text-[11px] text-ink-muted">
          koma-list.vercel.app
        </p>
      </div>
    </div>
  );
}
