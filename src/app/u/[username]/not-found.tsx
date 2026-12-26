'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

export default function PublicProfileNotFound() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-65" />

      <header className="relative z-10 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-10">
          <Link
            href="/"
            aria-label="Koma"
            className="group inline-flex h-9 shrink-0 items-center"
          >
            <span className="inline-flex sm:hidden">
              <KomaLogo variant="full" size="sm" />
            </span>
            <span className="hidden sm:inline-flex">
              <KomaLogo variant="full" size="md" />
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeLocaleControls compact />
            <Link
              href="/library"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright sm:px-3.5 sm:text-xs"
            >
              <span className="sm:hidden">{t.library.mobileNav.library}</span>
              <span className="hidden sm:inline">
                {t.publicProfile.notFound.goToLibrary}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex h-7 items-center rounded-full border border-accent/40 bg-accent-soft px-3.5 font-mono text-xs font-semibold leading-none text-accent-bright">
          {t.publicProfile.notFound.badge}
        </div>

        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {t.publicProfile.notFound.title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
          {t.publicProfile.notFound.descriptionBefore}{' '}
          <span className="font-mono font-semibold text-ink">@username</span>{' '}
          {t.publicProfile.notFound.descriptionAfter}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-6 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover"
          >
            {t.publicProfile.notFound.backHome}
          </Link>
          <Link
            href="/register"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-6 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright"
          >
            {t.publicProfile.notFound.createAccount}
          </Link>
        </div>
      </main>
    </div>
  );
}
