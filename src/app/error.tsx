'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

interface GlobalRouteErrorProps {
  error: Error & { digest?: string };
  reset?: () => void;
  retry?: () => void;
}

export default function GlobalRouteError({
  error,
  reset,
  retry,
}: GlobalRouteErrorProps) {
  const { t } = useI18n();

  useEffect(() => {
    console.error(
      '[Koma Error Boundary]',
      error.digest ? `digest=${error.digest}` : 'Render error captured',
    );
  }, [error]);

  const handleRetry = () => {
    if (retry) {
      retry();
      return;
    }
    reset?.();
  };

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-0 opacity-65" />

      <header className="relative z-10 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-3 px-3 sm:gap-4 sm:px-6 lg:px-10">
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

          <ThemeLocaleControls compact />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="inline-flex items-center rounded-full border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-1 font-mono text-xs font-semibold text-status-dropped">
          {t.systemPages.error.badge}
        </span>

        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {t.systemPages.error.title}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
          {t.systemPages.error.description}
        </p>

        {error.digest ? (
          <p className="mt-3 font-mono text-[11px] text-ink-muted">
            Ref: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-6 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover"
          >
            {t.systemPages.error.retryButton}
          </button>
          <Link
            href="/"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-6 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:text-accent-bright"
          >
            {t.systemPages.error.backHome}
          </Link>
        </div>
      </main>
    </div>
  );
}
