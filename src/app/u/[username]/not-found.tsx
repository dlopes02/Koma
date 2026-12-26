'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import {
  CinemaReveal,
  EmptyStateArt,
} from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

export default function PublicProfileNotFound() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-65" />

      <header className="velvet-glass relative z-10 border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent-bright/40 to-transparent"
        />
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
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright active:scale-[0.985] sm:px-3.5 sm:text-xs"
            >
              <span className="sm:hidden">{t.library.mobileNav.library}</span>
              <span className="hidden sm:inline">
                {t.publicProfile.notFound.goToLibrary}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute select-none font-display text-[132px] font-extrabold leading-none tracking-tighter text-ink/[0.045] sm:text-[210px]"
        >
          404
        </span>

        <CinemaReveal
          immediate
          y={16}
          className="velvet-surface relative w-full max-w-lg rounded-3xl px-6 py-10 sm:px-10 sm:py-12"
        >
          <div className="mx-auto flex flex-col items-center">
            <EmptyStateArt variant="profile" className="h-24 w-24" />

            <div className="mt-5 inline-flex h-7 items-center rounded-full border border-accent/40 bg-accent-soft px-3.5 font-mono text-xs font-semibold leading-none text-accent-bright">
              {t.publicProfile.notFound.badge}
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {t.publicProfile.notFound.title}
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-secondary sm:text-base">
              {t.publicProfile.notFound.descriptionBefore}{' '}
              <span className="font-mono font-semibold text-ink">
                @username
              </span>{' '}
              {t.publicProfile.notFound.descriptionAfter}
            </p>

            <div className="mt-8 flex w-full flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-6 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition duration-200 hover:bg-accent-hover hover:shadow-[0_10px_24px_-8px_rgba(145,47,64,0.6)] active:scale-[0.985]"
              >
                {t.publicProfile.notFound.backHome}
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-canvas/75 px-6 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright active:scale-[0.985]"
              >
                {t.publicProfile.notFound.createAccount}
              </Link>
            </div>
          </div>
        </CinemaReveal>
      </main>
    </div>
  );
}
