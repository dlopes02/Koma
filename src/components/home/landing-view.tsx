'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import type {
  ShowcaseMediaId,
  ShowcaseMediaMap,
} from '@/lib/showcase/showcase-media';

interface SessionUsernameProps {
  username: string | null;
}

type FormatFilterKey = 'all' | 'movie' | 'tv' | 'anime';

export function LandingHeaderNav({ username }: SessionUsernameProps) {
  const { t } = useI18n();

  if (username) {
    return (
      <nav className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold sm:gap-2 sm:text-xs">
        <Link
          href={`/u/${username}`}
          className="hidden h-9 max-w-[140px] shrink-0 items-center justify-center truncate rounded-xl border border-line bg-surface/90 px-3 font-mono leading-none whitespace-nowrap text-ink-secondary transition hover:border-line-strong hover:text-ink sm:inline-flex"
        >
          @{username}
        </Link>
        <Link
          href="/library"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-2.5 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-3.5"
        >
          <span className="sm:hidden">{t.library.mobileNav.library}</span>
          <span className="hidden sm:inline">{t.landing.navOpenLibrary}</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex shrink-0 items-center gap-1 text-[11px] font-semibold sm:gap-2 sm:text-xs">
      <Link
        href="/login"
        className="hidden h-9 shrink-0 items-center justify-center rounded-xl border border-transparent px-2 leading-none whitespace-nowrap text-ink-secondary transition hover:border-line hover:bg-surface/80 hover:text-ink min-[420px]:inline-flex sm:px-3"
      >
        {t.landing.navSignIn}
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-2.5 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover sm:px-3.5"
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
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Link
          href="/library"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#912F40] px-5 text-sm font-semibold leading-none whitespace-nowrap text-[#FFFFFA] shadow-lg shadow-[#702632]/40 transition hover:bg-[#A9394C] sm:px-6"
        >
          <span>{t.landing.ctaPrimaryAuth}</span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link
          href={`/u/${username}`}
          className="inline-flex h-11 max-w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-[#40434E]/80 bg-[#181920]/80 px-4 text-sm font-medium leading-none text-[#FFFFFA] backdrop-blur-md transition hover:border-[#DF5B72]/70 hover:bg-[#232530]/90 sm:px-5"
        >
          <span className="truncate">
            {t.landing.ctaSecondaryAuthPrefix} (@{username})
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#912F40] px-6 text-sm font-semibold leading-none whitespace-nowrap text-[#FFFFFA] shadow-lg shadow-[#702632]/40 transition hover:bg-[#A9394C]"
      >
        <span>{t.landing.ctaPrimaryGuest}</span>
        <span aria-hidden="true">→</span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#40434E]/80 bg-[#181920]/80 px-5 text-sm font-medium leading-none whitespace-nowrap text-[#FFFFFA] backdrop-blur-md transition hover:border-[#DF5B72]/70 hover:bg-[#232530]/90"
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
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-md transition hover:bg-accent-hover"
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
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-md transition hover:bg-accent-hover"
      >
        <span>{t.landing.finalCta.primaryGuest}</span>
        <span aria-hidden="true">→</span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-canvas px-6 text-sm font-medium leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated"
      >
        {t.landing.finalCta.secondaryGuest}
      </Link>
    </div>
  );
}

const CATALOG_CARD_VISUALS: Record<
  string,
  {
    gradient: string;
    progressPct: number;
    motif: 'astral' | 'eclipse' | 'corridor' | 'threads' | 'horizon' | 'botanical';
  }
> = {
  frieren: {
    gradient: 'from-[#180E25] via-[#3F1F5C] to-[#702632]',
    progressPct: 100,
    motif: 'astral',
  },
  'dune-2': {
    gradient: 'from-[#1A0A0B] via-[#702632] to-[#B57C14]',
    progressPct: 100,
    motif: 'eclipse',
  },
  severance: {
    gradient: 'from-[#0A131E] via-[#1B3A57] to-[#40434E]',
    progressPct: 84,
    motif: 'corridor',
  },
  'past-lives': {
    gradient: 'from-[#141321] via-[#3A2742] to-[#912F40]',
    progressPct: 100,
    motif: 'threads',
  },
  shogun: {
    gradient: 'from-[#150B0E] via-[#531E29] to-[#40434E]',
    progressPct: 100,
    motif: 'horizon',
  },
  apothecary: {
    gradient: 'from-[#12161E] via-[#4C2446] to-[#912F40]',
    progressPct: 75,
    motif: 'botanical',
  },
};

const FORMAT_BADGE_OVERLAY: Record<'movie' | 'tv' | 'anime', string> = {
  movie: 'border-[#DF5B72]/45 text-[#F69AA9]',
  tv: 'border-[#63B3ED]/45 text-[#9CD3F8]',
  anime: 'border-[#C084FC]/45 text-[#DFB8FE]',
};

const FORMAT_DOT_CLASSES: Record<'movie' | 'tv' | 'anime', string> = {
  movie: 'bg-format-movie',
  tv: 'bg-format-tv',
  anime: 'bg-format-anime',
};

const STATUS_DOT_CLASSES: Record<'completed' | 'watching' | 'planned', string> = {
  completed: 'bg-status-completed',
  watching: 'bg-status-watching',
  planned: 'bg-status-planned',
};

function PosterArtworkSvg({
  motif,
}: {
  motif: 'astral' | 'eclipse' | 'corridor' | 'threads' | 'horizon' | 'botanical';
}) {
  if (motif === 'eclipse') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-90"
      >
        <circle cx="90" cy="102" r="44" fill="#EAB34B" fillOpacity="0.24" />
        <circle cx="96" cy="102" r="36" fill="#080705" fillOpacity="0.9" />
        <path
          d="M0 198 Q64 166 180 210 L180 270 L0 270 Z"
          fill="#120708"
          fillOpacity="0.72"
        />
        <path
          d="M0 222 Q98 190 180 230 L180 270 L0 270 Z"
          fill="#080705"
          fillOpacity="0.88"
        />
      </svg>
    );
  }

  if (motif === 'corridor') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-85"
      >
        <rect
          x="32"
          y="42"
          width="116"
          height="186"
          fill="none"
          stroke="#FFFFFA"
          strokeOpacity="0.22"
          strokeWidth="1.4"
        />
        <rect
          x="56"
          y="72"
          width="68"
          height="128"
          fill="none"
          stroke="#63B3ED"
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />
        <line
          x1="90"
          y1="26"
          x2="90"
          y2="244"
          stroke="#FFFFFA"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
        <circle cx="90" cy="136" r="14" fill="#63B3ED" fillOpacity="0.32" />
      </svg>
    );
  }

  if (motif === 'astral') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-90"
      >
        <circle
          cx="90"
          cy="112"
          r="50"
          fill="none"
          stroke="#C084FC"
          strokeOpacity="0.36"
          strokeWidth="1.4"
        />
        <circle
          cx="90"
          cy="112"
          r="30"
          fill="none"
          stroke="#EAB34B"
          strokeOpacity="0.45"
          strokeDasharray="4 4"
          strokeWidth="1.2"
        />
        <path
          d="M90 54 L96 106 L142 112 L96 118 L90 170 L84 118 L38 112 L84 106 Z"
          fill="#FFFFFA"
          fillOpacity="0.34"
        />
      </svg>
    );
  }

  if (motif === 'horizon') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-85"
      >
        <circle cx="90" cy="96" r="34" fill="#912F40" fillOpacity="0.55" />
        <line
          x1="16"
          y1="140"
          x2="164"
          y2="140"
          stroke="#FFFFFA"
          strokeOpacity="0.32"
          strokeWidth="1.2"
        />
        <path
          d="M28 176 L90 124 L152 176 L152 270 L28 270 Z"
          fill="#080705"
          fillOpacity="0.72"
        />
      </svg>
    );
  }

  if (motif === 'botanical') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 270"
        className="absolute inset-0 h-full w-full opacity-85"
      >
        <circle
          cx="90"
          cy="118"
          r="46"
          fill="none"
          stroke="#DF5B72"
          strokeOpacity="0.38"
          strokeWidth="1.4"
        />
        <path
          d="M90 66 C118 96, 118 140, 90 170 C62 140, 62 96, 90 66 Z"
          fill="#EAB34B"
          fillOpacity="0.22"
        />
        <circle cx="90" cy="118" r="8" fill="#FFFFFA" fillOpacity="0.6" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 270"
      className="absolute inset-0 h-full w-full opacity-85"
    >
      <path
        d="M18 205 C62 118, 118 118, 162 64"
        fill="none"
        stroke="#EAB34B"
        strokeOpacity="0.55"
        strokeWidth="2"
      />
      <path
        d="M18 68 C70 132, 112 138, 162 206"
        fill="none"
        stroke="#FFFFFA"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      <circle cx="90" cy="136" r="7" fill="#DF5B72" fillOpacity="0.88" />
    </svg>
  );
}

function HeroStageBackdrop({
  slideId,
}: {
  slideId: 'dune' | 'severance' | 'frieren';
}) {
  if (slideId === 'dune') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id="koma-dune-sun" cx="72%" cy="38%" r="48%">
            <stop offset="0%" stopColor="#EAB34B" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#912F40" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#080705" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#koma-dune-sun)" />
        <circle cx="690" cy="210" r="126" fill="#EAB34B" fillOpacity="0.16" />
        <circle cx="712" cy="210" r="102" fill="#080705" fillOpacity="0.84" />
        <circle
          cx="690"
          cy="210"
          r="158"
          fill="none"
          stroke="#FFFFFA"
          strokeOpacity="0.1"
          strokeWidth="1.2"
        />
        <path
          d="M280 540 Q520 355 960 430 L960 540 Z"
          fill="#702632"
          fillOpacity="0.28"
        />
        <path
          d="M360 540 Q660 400 960 480 L960 540 Z"
          fill="#080705"
          fillOpacity="0.85"
        />
      </svg>
    );
  }

  if (slideId === 'severance') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id="koma-sev-glow" cx="74%" cy="44%" r="50%">
            <stop offset="0%" stopColor="#63B3ED" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#40434E" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#080705" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#koma-sev-glow)" />
        <rect
          x="470"
          y="64"
          width="390"
          height="412"
          fill="none"
          stroke="#FFFFFA"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
        <rect
          x="535"
          y="112"
          width="260"
          height="316"
          fill="none"
          stroke="#63B3ED"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <rect
          x="595"
          y="162"
          width="140"
          height="216"
          fill="none"
          stroke="#912F40"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <line
          x1="665"
          y1="30"
          x2="665"
          y2="510"
          stroke="#FFFFFA"
          strokeOpacity="0.14"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 960 540"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
    >
      <defs>
        <radialGradient id="koma-frieren-glow" cx="73%" cy="42%" r="52%">
          <stop offset="0%" stopColor="#912F40" stopOpacity="0.48" />
          <stop offset="45%" stopColor="#702632" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#080705" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#koma-frieren-glow)" />
      <circle
        cx="685"
        cy="240"
        r="160"
        fill="none"
        stroke="#C084FC"
        strokeOpacity="0.22"
        strokeWidth="1.4"
      />
      <circle
        cx="685"
        cy="240"
        r="108"
        fill="none"
        stroke="#EAB34B"
        strokeOpacity="0.32"
        strokeDasharray="6 6"
        strokeWidth="1.4"
      />
      <path
        d="M685 88 L702 224 L832 240 L702 256 L685 392 L668 256 L538 240 L668 224 Z"
        fill="#FFFFFA"
        fillOpacity="0.15"
      />
      <circle cx="685" cy="240" r="18" fill="#DF5B72" fillOpacity="0.52" />
    </svg>
  );
}

const HERO_SLIDE_MEDIA_IDS: Record<
  'dune' | 'severance' | 'frieren',
  ShowcaseMediaId
> = {
  dune: 'dune-2',
  severance: 'severance',
  frieren: 'frieren',
};

const CATALOG_CARD_MEDIA_IDS: Record<string, ShowcaseMediaId> = {
  frieren: 'frieren',
  'dune-2': 'dune-2',
  severance: 'severance',
  'past-lives': 'past-lives',
  shogun: 'shogun',
  apothecary: 'apothecary',
};

const RANKING_MEDIA_IDS: Record<string, ShowcaseMediaId> = {
  '1': 'frieren',
  '2': 'dune-2',
  '3': 'severance',
  '4': 'shogun',
  '5': 'past-lives',
};

interface LandingViewProps {
  showcaseMedia?: ShowcaseMediaMap;
  headerNavSlot: ReactNode;
  heroCtaSlot: ReactNode;
  finalCtaSlot: ReactNode;
}

export function LandingView({
  showcaseMedia,
  headerNavSlot,
  heroCtaSlot,
  finalCtaSlot,
}: LandingViewProps) {
  const { t } = useI18n();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [catalogFormat, setCatalogFormat] = useState<FormatFilterKey>('all');
  const [failedImages, setFailedImages] = useState<Set<string>>(
    () => new Set(),
  );

  const markImageFailed = (imageKey: string) => {
    setFailedImages((prev) => {
      if (prev.has(imageKey)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(imageKey);
      return next;
    });
  };

  const slides = t.landing.heroShowcase.slides;
  const activeSlide = slides[activeSlideIndex] ?? slides[0];
  const activeHeroMediaId = HERO_SLIDE_MEDIA_IDS[activeSlide.id];
  const activeHeroArtwork = showcaseMedia?.[activeHeroMediaId];
  const activeHeroVisual =
    CATALOG_CARD_VISUALS[activeHeroMediaId] ?? CATALOG_CARD_VISUALS.frieren;

  const heroBackdropKey = `hero-backdrop:${activeHeroMediaId}`;
  const heroBackdropPosterKey = `hero-backdrop-poster:${activeHeroMediaId}`;
  const useHeroBackdrop =
    Boolean(activeHeroArtwork?.backdropUrl) &&
    !failedImages.has(heroBackdropKey);
  const useHeroPosterBackdrop =
    !useHeroBackdrop &&
    Boolean(activeHeroArtwork?.posterUrl) &&
    !failedImages.has(heroBackdropPosterKey);
  const heroStageImageUrl = useHeroBackdrop
    ? (activeHeroArtwork?.backdropUrl ?? null)
    : useHeroPosterBackdrop
      ? (activeHeroArtwork?.posterUrl ?? null)
      : null;
  const heroStageImageErrorKey = useHeroBackdrop
    ? heroBackdropKey
    : heroBackdropPosterKey;

  const heroThumbKey = `hero-thumb:${activeHeroMediaId}`;
  const heroThumbUrl =
    activeHeroArtwork?.posterUrl && !failedImages.has(heroThumbKey)
      ? activeHeroArtwork.posterUrl
      : null;

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const catalogTabs: { key: FormatFilterKey; label: string }[] = [
    { key: 'all', label: t.common.formats.allShort },
    { key: 'movie', label: t.common.formats.movies },
    { key: 'tv', label: t.common.formats.tvPlural },
    { key: 'anime', label: t.common.formats.anime },
  ];

  const visibleCatalogItems =
    catalogFormat === 'all'
      ? t.landing.catalogSection.items
      : t.landing.catalogSection.items.filter(
          (item) => item.formatKey === catalogFormat,
        );

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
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
            <span className="hidden h-6 items-center rounded-full border border-line bg-surface/80 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary md:inline-flex">
              {t.common.brandTagline}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <ThemeLocaleControls compact />
            {headerNavSlot}
          </div>
        </div>
      </header>

      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Full-Bleed Velvet Cinema Hero Stage */}
        <section className="relative w-full overflow-hidden border-b border-line bg-[#080705] text-[#FFFFFA]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(760px circle at 18% 22%, rgba(112, 38, 50, 0.42), transparent 62%), radial-gradient(640px circle at 82% 32%, rgba(145, 47, 64, 0.34), transparent 64%)',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-75 lg:w-[64%] lg:opacity-95"
          >
            {heroStageImageUrl ? (
              <Image
                key={heroStageImageUrl}
                src={heroStageImageUrl}
                alt=""
                fill
                priority
                sizes="(min-width: 1024px) 64vw, 100vw"
                className="object-cover object-center opacity-60 transition-opacity duration-500"
                onError={() => markImageFailed(heroStageImageErrorKey)}
              />
            ) : (
              <HeroStageBackdrop slideId={activeSlide.id} />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#080705] via-[#080705]/75 to-[#080705]/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080705] via-transparent to-[#080705]/55" />
          </div>

          <div className="relative mx-auto flex w-full max-w-[1920px] flex-col justify-between gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:min-h-[540px] lg:px-10 lg:py-20">
            <div className="grid min-w-0 items-end gap-10 lg:grid-cols-12">
              <div className="min-w-0 space-y-6 lg:col-span-7 xl:col-span-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#EAB34B]/40 bg-[#EAB34B]/15 px-3 font-mono text-xs font-bold tabular-nums text-[#EAB34B]">
                    ★ {activeSlide.score}
                  </span>
                  <span
                    className={`inline-flex h-7 items-center rounded-full border bg-[#101014]/85 px-3 font-mono text-[11px] font-bold tracking-wider backdrop-blur-md ${FORMAT_BADGE_OVERLAY[activeSlide.formatKey]}`}
                  >
                    {activeSlide.formatLabel}
                  </span>
                  <span className="inline-flex h-7 items-center rounded-full border border-[#40434E]/75 bg-[#101014]/80 px-3 font-mono text-[11px] font-semibold tabular-nums text-[#B4B6C2]">
                    {activeSlide.year} · {activeSlide.source}
                  </span>
                </div>

                <div className="space-y-3">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#DF5B72]">
                    {t.landing.eyebrow}
                  </p>
                  <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FFFFFA] sm:text-5xl xl:text-6xl xl:leading-[1.02]">
                    {t.landing.titleBefore}{' '}
                    <span className="text-[#DF5B72]">
                      {t.landing.titleAccent}
                    </span>
                    {t.landing.titleAfter}
                  </h1>
                  <p className="max-w-xl text-sm leading-relaxed text-[#B4B6C2] sm:text-base">
                    {t.landing.subtitle}
                  </p>
                </div>

                <div className="pt-1">{heroCtaSlot}</div>

                <div className="grid max-w-lg grid-cols-[repeat(3,minmax(0,1fr))] gap-2.5 border-t border-[#40434E]/45 pt-5 sm:gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-[#7B7E8C]">
                      {t.landing.metrics.sourcesLabel}
                    </p>
                    <p className="mt-1 truncate font-mono text-xs font-bold text-[#FFFFFA] sm:text-sm">
                      {t.landing.metrics.sourcesValue}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-[#7B7E8C]">
                      {t.landing.metrics.engineLabel}
                    </p>
                    <p className="mt-1 truncate font-mono text-xs font-bold text-[#FFFFFA] sm:text-sm">
                      {t.landing.metrics.engineValue}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-[#7B7E8C]">
                      {t.landing.metrics.identityLabel}
                    </p>
                    <p className="mt-1 truncate font-mono text-xs font-bold text-[#FFFFFA] sm:text-sm">
                      {t.landing.metrics.identityValue}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right-side Cinema Stage Showcase Spotlight & Carousel Controls */}
              <div className="flex min-w-0 flex-col items-stretch justify-end gap-4 lg:col-span-5 lg:items-end xl:col-span-6">
                <div className="w-full min-w-0 max-w-md rounded-2xl border border-[#40434E]/60 bg-[#101014]/80 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg border border-[#40434E]/70 bg-gradient-to-br ${activeHeroVisual.gradient}`}
                    >
                      {heroThumbUrl ? (
                        <Image
                          src={heroThumbUrl}
                          alt={activeSlide.title}
                          fill
                          sizes="56px"
                          className="object-cover"
                          onError={() => markImageFailed(heroThumbKey)}
                        />
                      ) : (
                        <PosterArtworkSvg motif={activeHeroVisual.motif} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[activeSlide.formatKey]}`}
                            />
                            <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B4B6C2]">
                              {activeSlide.statusLabel} · {activeSlide.progress}
                            </span>
                          </div>
                          <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-[#FFFFFA] sm:text-2xl">
                            {activeSlide.title}
                          </h2>
                        </div>
                        <span className="inline-flex h-8 shrink-0 items-center rounded-lg border border-[#EAB34B]/40 bg-[#EAB34B]/15 px-2.5 font-mono text-xs font-bold tabular-nums text-[#EAB34B]">
                          ★ {activeSlide.score}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#B4B6C2] sm:text-sm">
                        {activeSlide.synopsis}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#40434E]/45 pt-4">
                    <div className="flex items-center gap-1.5">
                      {slides.map((slide, idx) => {
                        const isActive = idx === activeSlideIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            aria-label={`${t.landing.heroShowcase.selectSlideAriaPrefix}: ${slide.title}`}
                            aria-pressed={isActive}
                            onClick={() => setActiveSlideIndex(idx)}
                            className={`h-2 rounded-full transition-all ${
                              isActive
                                ? 'w-8 bg-[#DF5B72]'
                                : 'w-2.5 bg-[#40434E] hover:bg-[#7B7E8C]'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevSlide}
                        aria-label={t.landing.heroShowcase.previousSlideAria}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#40434E]/75 bg-[#181920]/90 text-[#FFFFFA] transition hover:border-[#DF5B72]/70 hover:bg-[#232530]"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          fill="none"
                          className="h-4 w-4"
                        >
                          <path
                            d="M12.5 5.5L8 10l4.5 4.5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextSlide}
                        aria-label={t.landing.heroShowcase.nextSlideAria}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#40434E]/75 bg-[#181920]/90 text-[#FFFFFA] transition hover:border-[#DF5B72]/70 hover:bg-[#232530]"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          fill="none"
                          className="h-4 w-4"
                        >
                          <path
                            d="M7.5 5.5L12 10l-4.5 4.5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Asymmetric Section: Catalog & Top Highlights */}
        <section className="mx-auto w-full max-w-[1920px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <div className="grid min-w-0 items-start gap-8 lg:grid-cols-12 xl:gap-10">
            {/* Left: Unified Catalog Grid */}
            <div className="min-w-0 space-y-6 lg:col-span-8 xl:col-span-9">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-5 w-1 shrink-0 rounded-full bg-accent"
                  />
                  <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                    {t.landing.catalogSection.title}
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label={t.landing.catalogSection.tabsAria}
                  className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto"
                >
                  {catalogTabs.map((tab) => {
                    const active = catalogFormat === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCatalogFormat(tab.key)}
                        className={`inline-flex h-9 shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-semibold leading-none whitespace-nowrap transition ${
                          active
                            ? 'bg-accent text-accent-ink shadow-xs'
                            : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:gap-4 xl:grid-cols-[repeat(6,minmax(0,1fr))]">
                {visibleCatalogItems.map((card) => {
                  const visual =
                    CATALOG_CARD_VISUALS[card.id] ??
                    CATALOG_CARD_VISUALS.frieren;
                  const mediaId = CATALOG_CARD_MEDIA_IDS[card.id];
                  const posterKey = `catalog:${card.id}`;
                  const posterUrl = mediaId
                    ? (showcaseMedia?.[mediaId]?.posterUrl ?? null)
                    : null;
                  const showRealPoster =
                    Boolean(posterUrl) && !failedImages.has(posterKey);

                  return (
                    <article
                      key={card.id}
                      className="group flex min-w-0 flex-col gap-2.5"
                    >
                      <div
                        className={`relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-gradient-to-br transition duration-300 group-hover:-translate-y-0.5 group-hover:border-accent-bright/60 group-hover:shadow-lg ${visual.gradient}`}
                      >
                        {showRealPoster && posterUrl ? (
                          <Image
                            src={posterUrl}
                            alt={card.title}
                            fill
                            sizes="(min-width: 1280px) 14vw, (min-width: 640px) 30vw, 48vw"
                            className="object-cover transition duration-500 group-hover:scale-[1.04]"
                            onError={() => markImageFailed(posterKey)}
                          />
                        ) : (
                          <PosterArtworkSvg motif={visual.motif} />
                        )}

                        <div className="absolute inset-x-2 top-2 z-10 flex items-center justify-between gap-1">
                          <span className="inline-flex h-6 items-center gap-1 rounded-lg border border-[#EAB34B]/40 bg-black/75 px-2 font-mono text-[11px] font-bold tabular-nums text-[#EAB34B] backdrop-blur-md">
                            ★ {card.score}
                          </span>
                          <span
                            className={`inline-flex h-6 items-center rounded-lg border bg-black/75 px-1.5 text-[10px] font-semibold backdrop-blur-md ${FORMAT_BADGE_OVERLAY[card.formatKey]}`}
                          >
                            {card.formatLabel}
                          </span>
                        </div>

                        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2.5 pt-8">
                          <div className="flex min-w-0 items-center justify-between gap-1.5 font-mono text-[10px] font-medium tabular-nums text-[#FFFFFA]/85">
                            <span className="min-w-0 truncate">
                              {card.statusLabel}
                            </span>
                            <span className="shrink-0">{card.progress}</span>
                          </div>
                        </div>

                        <div className="absolute inset-x-0 bottom-0 z-10 h-1 bg-white/15">
                          <div
                            className={`h-full ${
                              card.statusKey === 'completed'
                                ? 'bg-[#34D399]'
                                : 'bg-[#912F40]'
                            }`}
                            style={{ width: `${visual.progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1 px-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[card.statusKey]}`}
                          />
                          <h3 className="truncate font-display text-sm font-semibold text-ink">
                            {card.title}
                          </h3>
                        </div>
                        <p className="truncate font-mono text-[11px] tabular-nums text-ink-muted">
                          {card.formatLabel} · {card.year}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Right: Top Highlights Ranked List */}
            <aside className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5 lg:col-span-4 xl:col-span-3">
              <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line pb-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-5 w-1 shrink-0 rounded-full bg-accent"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-extrabold tracking-tight text-ink">
                      {t.landing.catalogSection.rankingTitle}
                    </h2>
                    <p className="truncate font-mono text-[10px] text-ink-muted">
                      {t.landing.catalogSection.rankingSubtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-gold/35 bg-gold-soft px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap text-gold">
                  {t.landing.showcase.avgBadge}
                </span>
              </div>

              <ol className="mt-3 divide-y divide-line">
                {t.landing.catalogSection.ranking.map((item) => {
                  const mediaId = RANKING_MEDIA_IDS[item.rank];
                  const visual = mediaId
                    ? (CATALOG_CARD_VISUALS[mediaId] ??
                      CATALOG_CARD_VISUALS.frieren)
                    : CATALOG_CARD_VISUALS.frieren;
                  const thumbKey = `ranking:${item.rank}`;
                  const posterUrl = mediaId
                    ? (showcaseMedia?.[mediaId]?.posterUrl ?? null)
                    : null;
                  const showThumb =
                    Boolean(posterUrl) && !failedImages.has(thumbKey);

                  return (
                    <li
                      key={item.rank}
                      className="flex items-center gap-3 py-3 first:pt-2 last:pb-0"
                    >
                      <span
                        className={`w-6 shrink-0 text-center font-display text-2xl font-extrabold leading-none tabular-nums ${
                          item.rank === '1'
                            ? 'text-accent-bright'
                            : 'text-ink-muted/60'
                        }`}
                      >
                        {item.rank}
                      </span>

                      <div
                        className={`relative aspect-[2/3] w-9 shrink-0 overflow-hidden rounded-md border border-line bg-elevated bg-gradient-to-br ${visual.gradient}`}
                      >
                        {showThumb && posterUrl ? (
                          <Image
                            src={posterUrl}
                            alt={item.title}
                            fill
                            sizes="36px"
                            className="object-cover"
                            onError={() => markImageFailed(thumbKey)}
                          />
                        ) : (
                          <PosterArtworkSvg motif={visual.motif} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="truncate font-display text-sm font-bold text-ink">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-ink-secondary">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[item.formatKey]}`}
                          />
                          <span>{item.formatLabel}</span>
                          <span className="text-ink-muted">·</span>
                          <span className="font-mono tabular-nums text-ink-muted">
                            {item.progress}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex h-7 shrink-0 items-center rounded-lg border border-gold/30 bg-gold-soft px-2 font-mono text-xs font-bold tabular-nums text-gold">
                        ★ {item.score}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </aside>
          </div>
        </section>

        {/* 4 Minimalist Pillars */}
        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-[1920px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-5 w-1 shrink-0 rounded-full bg-accent"
                  />
                  <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-bright">
                    {t.landing.pillarsSection.eyebrow}
                  </p>
                </div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  {t.landing.pillarsSection.title}
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
                {t.landing.pillarsSection.subtitle}
              </p>
            </div>

            <div className="mt-8 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))]">
              {t.landing.pillarsSection.items.map((pillar) => (
                <article
                  key={pillar.number}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-accent-bright/45"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-accent-bright">
                        {pillar.number}
                      </span>
                      <span className="rounded-lg border border-line bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {pillar.tag}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold leading-snug text-ink">
                      {pillar.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {pillar.description}
                    </p>
                  </div>

                  <p className="mt-5 border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
                    {pillar.footnote}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="mx-auto w-full max-w-[1920px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <div className="relative overflow-hidden rounded-3xl border border-line-strong bg-surface px-5 py-12 text-center shadow-lg sm:px-12 sm:py-14">
            <div className="bg-koma-glow pointer-events-none absolute inset-0 opacity-85" />
            <div className="relative mx-auto max-w-2xl space-y-4">
              <span className="inline-flex h-7 items-center rounded-full border border-accent/40 bg-accent-soft px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-bright">
                {t.landing.finalCta.eyebrow}
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t.landing.finalCta.title}
              </h2>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {t.landing.finalCta.subtitle}
              </p>
              <div className="pt-2">{finalCtaSlot}</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface/50 py-6">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col items-center justify-between gap-3 px-4 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left lg:px-10">
          <div className="inline-flex items-center gap-3 font-medium text-ink-secondary">
            <KomaLogo variant="full" size="sm" />
            <span className="hidden text-line-strong sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">{t.landing.footer.tagline}</span>
          </div>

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
            <span
              className="hidden text-line-strong sm:inline"
              aria-hidden="true"
            >
              |
            </span>
            <span className="font-mono text-[11px]">
              {t.landing.footer.stack}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
