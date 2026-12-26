'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import {
  CinemaReveal,
  CinemaStagger,
  CinemaStaggerItem,
} from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

interface LegalDocumentViewProps {
  kind: 'privacy' | 'terms';
}

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
  const { t } = useI18n();
  const doc = kind === 'privacy' ? t.legal.privacy : t.legal.terms;
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const sectionIds = doc.sections.map((_, idx) => `legal-section-${idx + 1}`);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];

        if (visible) {
          const idx = sectionIds.indexOf(visible.target.id);
          if (idx >= 0) {
            setActiveSectionIndex(idx);
          }
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.05 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [doc.sections]);

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-65" />

      <header className="velvet-glass sticky top-0 z-30 border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent-bright/40 to-transparent"
        />
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-10">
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
              className="hidden h-9 shrink-0 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/60 hover:bg-elevated sm:inline-flex"
            >
              <span aria-hidden="true">←</span>
              <span>{t.legal.backHome}</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeLocaleControls compact />
            <Link
              href="/library"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright active:scale-[0.985] sm:px-3.5 sm:text-xs"
            >
              <span className="sm:hidden">{t.library.mobileNav.library}</span>
              <span className="hidden sm:inline">{t.legal.openLibrary}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-12">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav
              aria-label={t.legal.tocTitle}
              className="velvet-surface rounded-2xl p-4"
            >
              <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                {t.legal.tocTitle}
              </p>
              <ol className="space-y-1">
                {doc.sections.map((section, idx) => {
                  const sectionId = `legal-section-${idx + 1}`;
                  const isActive = idx === activeSectionIndex;
                  return (
                    <li key={section.title}>
                      <a
                        href={`#${sectionId}`}
                        onClick={() => setActiveSectionIndex(idx)}
                        className={`block rounded-xl border px-3 py-2 text-xs font-medium leading-snug transition ${
                          isActive
                            ? 'border-accent/35 bg-accent-soft text-accent-bright'
                            : 'border-transparent text-ink-secondary hover:bg-elevated/60 hover:text-ink'
                        }`}
                      >
                        {section.title}
                      </a>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 flex flex-col gap-1 border-t border-line pt-3 text-[11px]">
                <Link
                  href="/privacy"
                  aria-current={kind === 'privacy' ? 'page' : undefined}
                  className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                    kind === 'privacy'
                      ? 'text-accent-bright'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.landing.footer.privacyLink}
                </Link>
                <Link
                  href="/terms"
                  aria-current={kind === 'terms' ? 'page' : undefined}
                  className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                    kind === 'terms'
                      ? 'text-accent-bright'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.landing.footer.termsLink}
                </Link>
              </div>
            </nav>
          </aside>

          {/* Editorial Document Column */}
          <div className="min-w-0 max-w-3xl">
            <CinemaReveal immediate y={14}>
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
            </CinemaReveal>

            {/* Mobile Collapsible Table of Contents */}
            <div className="mt-6 lg:hidden">
              <div className="velvet-surface overflow-hidden rounded-2xl">
                <button
                  type="button"
                  aria-expanded={mobileTocOpen}
                  aria-label={t.legal.tocToggleAria}
                  onClick={() => setMobileTocOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-ink"
                >
                  <span className="font-mono uppercase tracking-[0.16em] text-ink-secondary">
                    {t.legal.tocTitle} ({doc.sections.length})
                  </span>
                  <span
                    aria-hidden="true"
                    className={`font-mono text-ink-muted transition-transform duration-200 ${
                      mobileTocOpen ? 'rotate-180' : ''
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {mobileTocOpen ? (
                  <ol className="space-y-1 border-t border-line px-3 py-2.5">
                    {doc.sections.map((section, idx) => {
                      const sectionId = `legal-section-${idx + 1}`;
                      return (
                        <li key={section.title}>
                          <a
                            href={`#${sectionId}`}
                            onClick={() => {
                              setActiveSectionIndex(idx);
                              setMobileTocOpen(false);
                            }}
                            className="block rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary transition hover:bg-elevated/60 hover:text-ink"
                          >
                            {section.title}
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                ) : null}
              </div>
            </div>

            <CinemaStagger immediate className="mt-7 space-y-5">
              {doc.sections.map((section, idx) => {
                const sectionId = `legal-section-${idx + 1}`;
                return (
                  <CinemaStaggerItem key={section.title} y={12}>
                    <article
                      id={sectionId}
                      className="velvet-surface scroll-mt-24 rounded-2xl p-5 sm:p-7"
                    >
                      <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                        {section.title}
                      </h2>
                      <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary sm:text-sm sm:leading-7">
                        {section.body}
                      </p>
                    </article>
                  </CinemaStaggerItem>
                );
              })}
            </CinemaStagger>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-line bg-surface/50 py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-ink-muted sm:px-6 lg:px-10">
          <span>{t.landing.footer.copyright}</span>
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
