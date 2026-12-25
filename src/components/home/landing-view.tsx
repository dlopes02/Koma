'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';

interface SessionUsernameProps {
  username: string | null;
}

export function LandingHeaderNav({ username }: SessionUsernameProps) {
  const { t } = useI18n();

  if (username) {
    return (
      <nav className="flex items-center gap-2 text-xs font-medium">
        <Link
          href={`/u/${username}`}
          className="hidden rounded-xl border border-line bg-elevated/70 px-3 py-2 font-mono text-ink-secondary transition hover:border-line-strong hover:text-ink sm:inline-flex"
        >
          @{username}
        </Link>
        <Link
          href="/library"
          className="inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
        >
          {t.landing.navOpenLibrary}
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-2 text-xs font-medium">
      <Link
        href="/login"
        className="inline-flex h-9 items-center justify-center rounded-xl px-3 text-ink-secondary transition hover:bg-elevated hover:text-ink"
      >
        {t.landing.navSignIn}
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-accent-ink shadow-xs transition hover:bg-accent-hover"
      >
        {t.landing.navRegister}
      </Link>
    </nav>
  );
}

export function LandingHeroActions({ username }: SessionUsernameProps) {
  const { t } = useI18n();

  if (username) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/library"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-md transition hover:bg-accent-hover"
        >
          <span>{t.landing.ctaPrimaryAuth}</span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link
          href={`/u/${username}`}
          className="inline-flex h-12 items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 text-sm font-medium text-ink transition hover:border-accent/45 hover:bg-elevated"
        >
          {t.landing.ctaSecondaryAuthPrefix} (@{username})
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-md transition hover:bg-accent-hover"
      >
        <span>{t.landing.ctaPrimaryGuest}</span>
        <span aria-hidden="true">→</span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-12 items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 text-sm font-medium text-ink transition hover:border-accent/45 hover:bg-elevated"
      >
        {t.landing.ctaSecondaryGuest}
      </Link>
    </div>
  );
}

export function LandingFinalActions({ username }: SessionUsernameProps) {
  const { t } = useI18n();

  if (username) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/library"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-7 text-sm font-semibold text-accent-ink shadow-md transition hover:bg-accent-hover"
        >
          <span>{t.landing.finalCta.primaryAuth}</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-accent px-7 text-sm font-semibold text-accent-ink shadow-md transition hover:bg-accent-hover"
      >
        <span>{t.landing.finalCta.primaryGuest}</span>
        <span aria-hidden="true">→</span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-12 items-center justify-center rounded-2xl border border-line-strong bg-canvas px-6 text-sm font-medium text-ink transition hover:border-accent/45 hover:bg-elevated"
      >
        {t.landing.finalCta.secondaryGuest}
      </Link>
    </div>
  );
}

const POSTER_ARTWORKS = [
  {
    gradient:
      'from-[#260D09] via-[#7F2418] to-[#D97706]',
    badgeColor: 'text-[#FF7D6B] border-[#FF5A45]/40',
    barColor: 'bg-[#34D399]',
    pct: 100,
    motif: 'eclipse',
  },
  {
    gradient:
      'from-[#061523] via-[#0B4368] to-[#22D3EE]',
    badgeColor: 'text-[#67E8F9] border-[#22D3EE]/40',
    barColor: 'bg-[#60A5FA]',
    pct: 84,
    motif: 'corridor',
  },
  {
    gradient:
      'from-[#190B2A] via-[#5B1D8A] to-[#E879F9]',
    badgeColor: 'text-[#F0ABFC] border-[#D946EF]/40',
    barColor: 'bg-[#34D399]',
    pct: 100,
    motif: 'astral',
  },
  {
    gradient:
      'from-[#111528] via-[#2B2E6E] to-[#E09F3E]',
    badgeColor: 'text-[#FF7D6B] border-[#FF5A45]/40',
    barColor: 'bg-[#34D399]',
    pct: 100,
    motif: 'threads',
  },
] as const;

const HISTOGRAM_DEMO_VALUES = [0, 0, 1, 2, 4, 7, 13, 21, 11, 5] as const;

function PosterGraphicArtwork({
  motif,
}: {
  motif: (typeof POSTER_ARTWORKS)[number]['motif'];
}) {
  if (motif === 'eclipse') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-85"
      >
        <circle cx="90" cy="108" r="46" fill="#FDE68A" fillOpacity="0.22" />
        <circle cx="96" cy="108" r="38" fill="#140705" fillOpacity="0.88" />
        <path
          d="M0 202 Q62 168 180 214 L180 270 L0 270 Z"
          fill="#120604"
          fillOpacity="0.72"
        />
        <path
          d="M0 225 Q95 190 180 232 L180 270 L0 270 Z"
          fill="#09090D"
          fillOpacity="0.86"
        />
      </svg>
    );
  }

  if (motif === 'corridor') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-80"
      >
        <rect
          x="34"
          y="42"
          width="112"
          height="186"
          fill="none"
          stroke="#E0F2FE"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <rect
          x="56"
          y="68"
          width="68"
          height="134"
          fill="none"
          stroke="#67E8F9"
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />
        <line
          x1="90"
          y1="24"
          x2="90"
          y2="246"
          stroke="#E0F2FE"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <circle cx="90" cy="135" r="14" fill="#22D3EE" fillOpacity="0.3" />
      </svg>
    );
  }

  if (motif === 'astral') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-85"
      >
        <circle
          cx="90"
          cy="115"
          r="52"
          fill="none"
          stroke="#F5D0FE"
          strokeOpacity="0.35"
          strokeWidth="1.4"
        />
        <circle
          cx="90"
          cy="115"
          r="30"
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.45"
          strokeDasharray="4 4"
          strokeWidth="1.2"
        />
        <path
          d="M90 54 L96 109 L144 115 L96 121 L90 176 L84 121 L36 115 L84 109 Z"
          fill="#FAF5FF"
          fillOpacity="0.36"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 270"
      className="absolute inset-0 h-full w-full opacity-80"
    >
      <path
        d="M18 205 C62 118, 118 118, 162 64"
        fill="none"
        stroke="#FDE68A"
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      <path
        d="M18 68 C70 132, 112 138, 162 206"
        fill="none"
        stroke="#F5F0E6"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      <circle cx="90" cy="136" r="7" fill="#F6B73C" fillOpacity="0.85" />
    </svg>
  );
}

interface LandingViewProps {
  headerNavSlot: ReactNode;
  heroCtaSlot: ReactNode;
  finalCtaSlot: ReactNode;
}

export function LandingView({
  headerNavSlot,
  heroCtaSlot,
  finalCtaSlot,
}: LandingViewProps) {
  const { t } = useI18n();
  const maxHist = Math.max(...HISTOGRAM_DEMO_VALUES);

  return (
    <div className="relative flex min-h-screen flex-1 flex-col overflow-x-hidden bg-canvas text-ink">
      <div className="bg-koma-glow pointer-events-none absolute inset-0" />
      <div className="bg-koma-grid pointer-events-none absolute inset-x-0 top-0 h-[780px] opacity-75" />

      <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-display text-xs font-extrabold text-accent-ink shadow-xs">
                K
              </span>
              <span>Koma</span>
            </Link>
            <span className="hidden rounded-full border border-line bg-surface/80 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-widest text-ink-secondary md:inline-flex">
              {t.common.brandTagline}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeLocaleControls />
            {headerNavSlot}
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col">
        <section className="mx-auto w-full max-w-[1920px] px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:px-10 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 xl:gap-14">
            <div className="space-y-7 lg:col-span-5">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-line-strong bg-surface/85 px-3.5 py-1.5 text-xs font-medium text-ink-secondary shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                </span>
                <span>{t.landing.eyebrow}</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl xl:text-6xl 2xl:text-[4.25rem] 2xl:leading-[0.98]">
                {t.landing.titleBefore}{' '}
                <span className="text-accent">{t.landing.titleAccent}</span>
                {t.landing.titleAfter}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                {t.landing.subtitle}
              </p>

              {heroCtaSlot}

              <div className="grid grid-cols-3 gap-3 border-t border-line pt-6">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    {t.landing.metrics.sourcesLabel}
                  </p>
                  <p className="font-mono text-xs font-bold text-ink sm:text-sm">
                    {t.landing.metrics.sourcesValue}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    {t.landing.metrics.engineLabel}
                  </p>
                  <p className="font-mono text-xs font-bold text-ink sm:text-sm">
                    {t.landing.metrics.engineValue}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    {t.landing.metrics.identityLabel}
                  </p>
                  <p className="font-mono text-xs font-bold text-ink sm:text-sm">
                    {t.landing.metrics.identityValue}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-line-strong bg-surface/95 p-4 shadow-2xl sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft font-display text-xs font-bold text-accent">
                      ED
                    </span>
                    <span className="font-mono text-xs font-bold text-ink sm:text-sm">
                      {t.landing.showcase.handle}
                    </span>
                    <span className="rounded-full border border-accent/35 bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-accent">
                      {t.landing.showcase.liveTag}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg border border-gold/35 bg-gold-soft px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-gold">
                      {t.landing.showcase.avgBadge}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      {t.landing.showcase.episodesBadge}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  {t.landing.showcase.cards.map((card, index) => {
                    const art = POSTER_ARTWORKS[index] ?? POSTER_ARTWORKS[0];
                    return (
                      <div
                        key={card.title}
                        className="group flex flex-col gap-2.5 rounded-2xl border border-line bg-elevated/45 p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-line-strong"
                      >
                        <div
                          className={`relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-gradient-to-br ${art.gradient}`}
                        >
                          <PosterGraphicArtwork motif={art.motif} />

                          <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1">
                            <span
                              className={`rounded-md border bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5F0E6] backdrop-blur-md ${art.badgeColor}`}
                            >
                              {card.format}
                            </span>
                            <span className="rounded-md border border-[#F6B73C]/40 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#F6B73C] backdrop-blur-md">
                              ★ {card.score}
                            </span>
                          </div>

                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2.5 pt-8">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#F5F0E6]/75">
                              {card.year} · {card.source}
                            </p>
                            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/20">
                              <div
                                className={`h-full rounded-full ${art.barColor}`}
                                style={{ width: `${art.pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 px-0.5">
                          <p className="truncate font-display text-xs font-bold text-ink sm:text-sm">
                            {card.title}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                            <span>{card.status}</span>
                            <span className="font-mono font-semibold tabular-nums text-ink">
                              {card.progress}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-3.5 md:grid-cols-2">
                  <div className="rounded-2xl border border-line bg-elevated/45 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        {t.landing.showcase.histogramTitle}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {t.landing.showcase.histogramMeta}
                      </span>
                    </div>

                    <div className="mt-3 grid h-16 grid-cols-10 items-end gap-1.5">
                      {HISTOGRAM_DEMO_VALUES.map((val, idx) => {
                        const heightPct =
                          val > 0
                            ? Math.max(16, Math.round((val / maxHist) * 100))
                            : 8;
                        return (
                          <div
                            key={idx}
                            className="flex h-full flex-col items-center justify-end gap-1"
                          >
                            <div className="flex h-12 w-full items-end">
                              <div
                                className={`w-full rounded-t-sm ${
                                  val > 0
                                    ? idx >= 7
                                      ? 'bg-accent'
                                      : 'bg-gold'
                                    : 'bg-subtle'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span className="font-mono text-[9px] tabular-nums text-ink-muted">
                              {idx + 1}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-line bg-elevated/45 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {t.landing.showcase.reviewLabel}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {t.landing.showcase.reviewWork}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs italic leading-relaxed text-ink">
                      {t.landing.showcase.reviewQuote}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-ink-muted">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-format-movie" />
                      {t.common.formats.movies}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-format-tv" />
                      {t.common.formats.tvPlural}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-format-anime" />
                      {t.common.formats.anime}
                    </span>
                  </div>
                  <span className="font-mono">{t.landing.showcase.footerMeta}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="w-full border-y border-line bg-surface/75 py-3.5">
          <div className="mx-auto flex w-full max-w-[1920px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 sm:px-6 lg:px-10">
            {t.landing.ticker.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-2.5 font-mono text-[11px] font-semibold tracking-wider text-ink-secondary"
              >
                <span className="text-accent" aria-hidden="true">
                  ◆
                </span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>

        <section className="mx-auto w-full max-w-[1920px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
          <div className="max-w-2xl space-y-2.5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
              {t.landing.pillarsSection.eyebrow}
            </p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {t.landing.pillarsSection.title}
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
              {t.landing.pillarsSection.subtitle}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.landing.pillarsSection.items.map((pillar) => (
              <article
                key={pillar.number}
                className="group flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-accent/45"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-extrabold text-accent">
                      {pillar.number}
                    </span>
                    <span className="rounded-full border border-line bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                      {pillar.tag}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold leading-snug text-ink">
                    {pillar.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-line pt-3.5 font-mono text-[11px] text-ink-muted">
                  {pillar.footnote}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1920px] px-4 pb-16 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-surface px-6 py-12 text-center shadow-lg sm:px-12 sm:py-16">
            <div className="bg-koma-glow pointer-events-none absolute inset-0 opacity-80" />
            <div className="relative mx-auto max-w-2xl space-y-5">
              <span className="inline-flex rounded-full border border-accent/35 bg-accent-soft px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                {t.landing.finalCta.eyebrow}
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t.landing.finalCta.title}
              </h2>
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
                {t.landing.finalCta.subtitle}
              </p>
              <div className="pt-2">{finalCtaSlot}</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface/50 py-6">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col items-center justify-between gap-3 px-4 text-xs text-ink-muted sm:flex-row sm:px-6 lg:px-10">
          <span className="font-medium text-ink-secondary">
            {t.landing.footer.tagline}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link
              href="/privacy"
              className="font-medium text-ink-secondary transition hover:text-ink"
            >
              {t.landing.footer.privacyLink}
            </Link>
            <Link
              href="/terms"
              className="font-medium text-ink-secondary transition hover:text-ink"
            >
              {t.landing.footer.termsLink}
            </Link>
            <span className="hidden text-line-strong sm:inline" aria-hidden="true">
              |
            </span>
            <span className="font-mono text-[11px]">{t.landing.footer.stack}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
