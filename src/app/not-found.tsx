'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

export default function GlobalNotFound() {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-screen flex-1 flex-col bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-65" />

      <header className="relative z-10 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink shadow-xs">
              K
            </span>
            <span>Koma</span>
          </Link>

          <ThemeLocaleControls />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="inline-flex items-center rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1 font-mono text-xs font-semibold text-accent">
          {t.systemPages.notFound.badge}
        </span>

        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {t.systemPages.notFound.title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
          {t.systemPages.notFound.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-accent px-6 text-xs font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
          >
            {t.systemPages.notFound.backHome}
          </Link>
          <Link
            href="/library"
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-line-strong bg-surface px-6 text-xs font-semibold text-ink transition hover:border-accent/50 hover:text-accent"
          >
            {t.systemPages.notFound.openLibrary}
          </Link>
        </div>
      </main>
    </div>
  );
}
