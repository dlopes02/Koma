'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

interface LegalDocumentViewProps {
  kind: 'privacy' | 'terms';
}

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
  const { t } = useI18n();
  const doc = kind === 'privacy' ? t.legal.privacy : t.legal.terms;

  return (
    <div className="relative flex min-h-screen flex-1 flex-col bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65" />

      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink shadow-xs">
                K
              </span>
              <span>Koma</span>
            </Link>

            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-semibold text-ink-secondary transition hover:text-ink sm:inline-flex"
            >
              <span aria-hidden="true">←</span>
              <span>{t.legal.backHome}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeLocaleControls />
            <Link
              href="/library"
              className="inline-flex h-9 items-center rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink transition hover:border-accent/50 hover:text-accent"
            >
              {t.legal.openLibrary}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-4 border-b border-line pb-8">
          <span className="inline-flex rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-accent">
            {doc.badge}
          </span>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
            {doc.title}
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
            {doc.intro}
          </p>
          <p className="font-mono text-xs text-ink-muted">
            {t.legal.lastUpdatedLabel}
          </p>
        </div>

        <div className="mt-8 space-y-5">
          {doc.sections.map((section) => (
            <article
              key={section.title}
              className="rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6"
            >
              <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                {section.title}
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                {section.body}
              </p>
            </article>
          ))}
        </div>
      </main>

      <footer className="relative z-10 border-t border-line bg-surface/50 py-6">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-ink-muted sm:px-6 lg:px-10">
          <span>{t.landing.footer.tagline}</span>
          <div className="flex items-center gap-4 font-medium text-ink-secondary">
            <Link
              href="/privacy"
              aria-current={kind === 'privacy' ? 'page' : undefined}
              className={`transition hover:text-ink ${
                kind === 'privacy' ? 'text-accent' : ''
              }`}
            >
              {t.landing.footer.privacyLink}
            </Link>
            <Link
              href="/terms"
              aria-current={kind === 'terms' ? 'page' : undefined}
              className={`transition hover:text-ink ${
                kind === 'terms' ? 'text-accent' : ''
              }`}
            >
              {t.landing.footer.termsLink}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
