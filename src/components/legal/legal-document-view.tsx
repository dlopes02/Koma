'use client';

import Link from 'next/link';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

interface LegalDocumentViewProps {
  kind: 'privacy' | 'terms';
}

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
  const { t } = useI18n();
  const doc = kind === 'privacy' ? t.legal.privacy : t.legal.terms;

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65" />

      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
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

            <Link
              href="/"
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold leading-none whitespace-nowrap text-ink-secondary transition hover:bg-surface hover:text-ink sm:inline-flex"
            >
              <span aria-hidden="true">←</span>
              <span>{t.legal.backHome}</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeLocaleControls compact />
            <Link
              href="/library"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright sm:px-3.5 sm:text-xs"
            >
              <span className="sm:hidden">{t.library.mobileNav.library}</span>
              <span className="hidden sm:inline">{t.legal.openLibrary}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="space-y-4 border-b border-line pb-8">
          <span className="inline-flex h-7 items-center rounded-full border border-accent/40 bg-accent-soft px-3.5 font-mono text-xs font-semibold uppercase leading-none tracking-wider text-accent-bright">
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
                kind === 'privacy' ? 'text-accent-bright' : ''
              }`}
            >
              {t.landing.footer.privacyLink}
            </Link>
            <Link
              href="/terms"
              aria-current={kind === 'terms' ? 'page' : undefined}
              className={`transition hover:text-ink ${
                kind === 'terms' ? 'text-accent-bright' : ''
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
