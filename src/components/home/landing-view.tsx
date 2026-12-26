'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  CatalogCardDetails,
  RankingRowDetails,
} from '@/components/home/catalog-card-details';
import { useReloadRotation } from '@/components/home/use-reload-rotation';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  AccountMenu,
  type AccountMenuUser,
} from '@/components/shared/account-menu';
import { KomaLogo } from '@/components/shared/koma-logo';
import {
  CINEMA_EASE,
  CinemaReveal,
  CinemaStagger,
  CinemaStaggerItem,
  SlidingTabPill,
} from '@/components/shared/motion-primitives';
import { ThemeLocaleControls } from '@/components/shared/theme-locale-controls';
import type {
  HeroShowcaseItem,
  ShowcaseMediaId,
  ShowcaseMediaMap,
} from '@/lib/showcase/showcase-media';

interface SessionUsernameProps {
  username: string | null;
}

interface LandingHeaderNavProps {
  user: AccountMenuUser | null;
}

type FormatFilterKey = 'all' | 'movie' | 'tv' | 'anime';

const HERO_AUTOPLAY_MS = 6500;
const HERO_BATCH_SIZE = 5;
const HERO_ROTATION_INTERVAL_MS = 5 * 60 * 1000;
const HERO_BATCH_STORAGE_KEY = 'koma-hero-batch-idx';
const CATALOG_SET_SIZE = 6;
const CATALOG_SET_STORAGE_KEY = 'koma-catalog-set-idx';

export function LandingHeaderNav({ user }: LandingHeaderNavProps) {
  const { t } = useI18n();

  if (user) {
    return (
      <nav className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold sm:gap-2 sm:text-xs">
        <Link
          href="/library"
          className="hidden h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-3.5 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover hover:shadow-[0_8px_22px_-6px_rgba(145,47,64,0.65)] active:scale-[0.985] sm:inline-flex"
        >
          {t.landing.navOpenLibrary}
        </Link>
        <AccountMenu user={user} currentRoute="home" />
      </nav>
    );
  }

  return (
    <nav className="flex shrink-0 items-center gap-1 text-[11px] font-semibold sm:gap-2 sm:text-xs">
      <Link
        href="/login"
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-2 text-[11px] font-semibold leading-none whitespace-nowrap text-ink shadow-xs transition hover:border-accent-bright/70 hover:bg-elevated sm:px-3 sm:text-xs"
      >
        {t.landing.navSignIn}
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-2 leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover hover:shadow-[0_8px_22px_-6px_rgba(145,47,64,0.65)] active:scale-[0.985] sm:px-3.5"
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
          className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-[0_12px_30px_-8px_rgba(145,47,64,0.55)] transition duration-200 hover:bg-accent-hover hover:shadow-[0_14px_34px_-6px_rgba(190,46,73,0.5)] active:scale-[0.985] sm:px-6 dark:bg-[#912F40] dark:text-[#FFFFFA] dark:shadow-[0_12px_30px_-8px_rgba(145,47,64,0.75)] dark:hover:bg-[#A9394C]"
        >
          <span>{t.landing.ctaPrimaryAuth}</span>
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            →
          </span>
        </Link>
        <Link
          href={`/u/${username}`}
          className="inline-flex h-11 max-w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 text-sm font-medium leading-none text-ink shadow-xs transition duration-200 hover:border-accent-bright/70 hover:bg-elevated active:scale-[0.985] sm:px-5 dark:border-white/20 dark:bg-[#101014]/82 dark:text-[#FFFFFA] dark:backdrop-blur-xl dark:hover:border-[#DF5B72]/60 dark:hover:bg-[#232530]/85"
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
        className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-[0_12px_30px_-8px_rgba(145,47,64,0.55)] transition duration-200 hover:bg-accent-hover hover:shadow-[0_14px_34px_-6px_rgba(190,46,73,0.5)] active:scale-[0.985] dark:bg-[#912F40] dark:text-[#FFFFFA] dark:shadow-[0_12px_30px_-8px_rgba(145,47,64,0.75)] dark:hover:bg-[#A9394C]"
      >
        <span>{t.landing.ctaPrimaryGuest}</span>
        <span
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-0.5"
        >
          →
        </span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-5 text-sm font-medium leading-none whitespace-nowrap text-ink shadow-xs transition duration-200 hover:border-accent-bright/70 hover:bg-elevated active:scale-[0.985] dark:border-white/20 dark:bg-[#101014]/82 dark:text-[#FFFFFA] dark:backdrop-blur-xl dark:hover:border-[#DF5B72]/60 dark:hover:bg-[#232530]/85"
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
          className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-[0_12px_28px_-8px_rgba(145,47,64,0.6)] transition duration-200 hover:bg-accent-hover hover:shadow-[0_14px_32px_-6px_rgba(223,91,114,0.52)] active:scale-[0.985]"
        >
          <span>{t.landing.finalCta.primaryAuth}</span>
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          >
            →
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Link
        href="/register"
        className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-semibold leading-none whitespace-nowrap text-accent-ink shadow-[0_12px_28px_-8px_rgba(145,47,64,0.6)] transition duration-200 hover:bg-accent-hover hover:shadow-[0_14px_32px_-6px_rgba(223,91,114,0.52)] active:scale-[0.985]"
      >
        <span>{t.landing.finalCta.primaryGuest}</span>
        <span
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-0.5"
        >
          →
        </span>
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-6 text-sm font-medium leading-none whitespace-nowrap text-ink shadow-xs transition duration-200 hover:border-accent-bright/60 hover:bg-elevated active:scale-[0.985] dark:bg-canvas/80"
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

const FORMAT_BADGE_HERO: Record<'movie' | 'tv' | 'anime', string> = {
  movie:
    'border-format-movie/35 bg-surface/90 text-format-movie shadow-xs dark:border-[#DF5B72]/45 dark:bg-[#101014]/85 dark:text-[#F69AA9]',
  tv: 'border-format-tv/35 bg-surface/90 text-format-tv shadow-xs dark:border-[#63B3ED]/45 dark:bg-[#101014]/85 dark:text-[#9CD3F8]',
  anime:
    'border-format-anime/35 bg-surface/90 text-format-anime shadow-xs dark:border-[#C084FC]/45 dark:bg-[#101014]/85 dark:text-[#DFB8FE]',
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

const HISTOGRAM_BARS = [16, 22, 18, 28, 36, 52, 68, 86, 100, 74] as const;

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

/** Small illustration for each tutorial step, using the real UI labels. */
function BentoPillarPreview({
  pillarNumber,
  demoEpisode,
  onIncrementEpisode,
}: {
  pillarNumber: string;
  demoEpisode: number;
  onIncrementEpisode: () => void;
}) {
  const { t } = useI18n();
  const { searchQuery, profileHandle } = t.landing.pillarsSection.bento;

  if (pillarNumber === '01') {
    return (
      <div
        aria-hidden="true"
        className="mb-4 rounded-xl border border-line bg-canvas/85 p-3"
      >
        <div className="flex items-center gap-2 rounded-lg border border-line bg-elevated/80 px-2.5 py-2">
          <span className="shrink-0 font-mono text-[11px] font-bold text-accent-bright">
            @
          </span>
          <span className="truncate font-mono text-[11px] text-ink-muted">
            {profileHandle}
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex h-7 items-center rounded-lg bg-accent px-2.5 text-[11px] font-semibold text-accent-ink">
            {t.auth.register.title}
          </span>
          <span className="inline-flex h-7 items-center rounded-lg border border-line-strong bg-surface px-2.5 text-[11px] font-semibold text-ink">
            {t.auth.google.continueButton}
          </span>
        </div>
      </div>
    );
  }

  if (pillarNumber === '02') {
    return (
      <div
        aria-hidden="true"
        className="mb-4 rounded-xl border border-line bg-canvas/85 p-3"
      >
        <div className="flex items-center gap-2 rounded-lg border border-line bg-elevated/80 px-2.5 py-2">
          <span className="inline-flex h-5 shrink-0 items-center rounded border border-line-strong bg-surface px-1.5 font-mono text-[10px] font-semibold text-ink-secondary">
            Ctrl K
          </span>
          <span className="truncate font-mono text-[11px] text-ink-muted">
            {searchQuery}
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {(['movie', 'tv', 'anime'] as const).map((format) => (
            <span
              key={format}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-elevated px-2 text-[10px] font-semibold text-ink-secondary"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT_CLASSES[format]}`}
              />
              {t.common.formats[format]}
            </span>
          ))}
          <span className="ml-auto inline-flex h-7 items-center rounded-lg bg-accent px-2.5 text-[11px] font-semibold whitespace-nowrap text-accent-ink">
            {t.library.search.add}
          </span>
        </div>
      </div>
    );
  }

  if (pillarNumber === '03') {
    const isCompleted = demoEpisode >= 19;
    const statusKey = isCompleted ? 'completed' : 'watching';

    return (
      <div className="mb-4 rounded-xl border border-line bg-canvas/85 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold text-ink">
              Severance
            </p>
            <p className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-ink-muted">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASSES[statusKey]}`}
              />
              <span>
                {t.common.statuses[statusKey]} · {demoEpisode} / 19
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onIncrementEpisode}
            aria-label={`${t.library.card.incrementAriaPrefix} Severance`}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-accent-bright/65 bg-accent px-2.5 font-mono text-xs font-bold text-accent-ink shadow-[0_0_16px_-4px_rgba(223,91,114,0.75)] ring-1 ring-accent-bright/40 transition hover:border-accent-bright hover:bg-accent-hover active:scale-95"
          >
            +1
          </button>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <motion.div
            className={`h-full rounded-full ${
              isCompleted ? 'bg-status-completed' : 'bg-accent-bright'
            }`}
            animate={{ width: `${Math.round((demoEpisode / 19) * 100)}%` }}
            transition={{ duration: 0.35, ease: CINEMA_EASE }}
          />
        </div>
        <div
          aria-hidden="true"
          className="mt-2.5 flex items-center justify-between gap-2 font-mono text-[10px] text-ink-muted"
        >
          <span className="truncate">
            {t.common.views.gallery} · {t.common.views.compact}
          </span>
          <span className="shrink-0 font-bold text-gold">★ 9</span>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="mb-4 rounded-xl border border-line bg-canvas/85 p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[10px] font-semibold text-ink-secondary">
          {profileHandle}
        </span>
        <span className="shrink-0 rounded-md border border-line-strong bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-ink">
          {t.library.copyLink}
        </span>
      </div>
      <div className="flex h-12 items-end gap-1 rounded-lg bg-elevated/70 px-2 pb-1.5 pt-2">
        {HISTOGRAM_BARS.map((height, idx) => (
          <motion.span
            key={idx}
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 0.45,
              delay: idx * 0.035,
              ease: CINEMA_EASE,
            }}
            style={{ height: `${height}%` }}
            className={`flex-1 origin-bottom rounded-t-xs ${
              idx >= 7 ? 'bg-gold' : 'bg-accent/70'
            }`}
          />
        ))}
      </div>
    </div>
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

const RANKING_MEDIA_IDS: Record<string, ShowcaseMediaId> = {
  '1': 'frieren',
  '2': 'dune-2',
  '3': 'severance',
  '4': 'shogun',
  '5': 'past-lives',
};

interface LandingViewProps {
  showcaseMedia?: ShowcaseMediaMap;
  heroPool?: HeroShowcaseItem[];
  headerNavSlot: ReactNode;
  heroCtaSlot: ReactNode;
  finalCtaSlot: ReactNode;
}

interface ResolvedHeroSlide {
  id: string;
  fallbackBackdropId: 'dune' | 'severance' | 'frieren';
  fallbackVisualKey: ShowcaseMediaId;
  title: string;
  formatKey: 'movie' | 'tv' | 'anime';
  formatLabel: string;
  year: string;
  score: string;
  progress: string;
  statusLabel: string;
  source: string;
  synopsis: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  progressPct: number;
}

const FORMAT_FALLBACK_VISUAL: Record<
  'movie' | 'tv' | 'anime',
  { backdropId: 'dune' | 'severance' | 'frieren'; visualKey: ShowcaseMediaId }
> = {
  movie: { backdropId: 'dune', visualKey: 'dune-2' },
  tv: { backdropId: 'severance', visualKey: 'severance' },
  anime: { backdropId: 'frieren', visualKey: 'frieren' },
};

function getCatalogProgressPct(progress: string): number {
  const [done, total] = progress
    .split('/')
    .map((part) => Number.parseInt(part, 10));
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

export function LandingView({
  showcaseMedia,
  heroPool,
  headerNavSlot,
  heroCtaSlot,
  finalCtaSlot,
}: LandingViewProps) {
  const { t } = useI18n();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [batchIndex, setBatchIndex] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [catalogFormat, setCatalogFormat] = useState<FormatFilterKey>('all');
  const [demoEpisode, setDemoEpisode] = useState(16);
  const catalogSetIndex = useReloadRotation(
    CATALOG_SET_STORAGE_KEY,
    Math.ceil(t.landing.catalogSection.items.length / CATALOG_SET_SIZE),
  );
  const [failedImages, setFailedImages] = useState<Set<string>>(
    () => new Set(),
  );

  const hasHandledMountBatchRef = useRef(false);
  const resolvedMountBatchRef = useRef<number | null>(null);
  const batchIndexRef = useRef(0);

  const hasDynamicHeroPool = Boolean(
    heroPool && heroPool.length >= HERO_BATCH_SIZE,
  );
  const totalHeroBatches =
    hasDynamicHeroPool && heroPool
      ? Math.ceil(heroPool.length / HERO_BATCH_SIZE)
      : 1;
  const canRotateHeroBatches = Boolean(
    hasDynamicHeroPool && heroPool && heroPool.length > HERO_BATCH_SIZE,
  );

  const advanceHeroBatch = useCallback(() => {
    if (!canRotateHeroBatches) {
      return;
    }

    const nextBatch = (batchIndexRef.current + 1) % totalHeroBatches;
    batchIndexRef.current = nextBatch;
    try {
      window.sessionStorage.setItem(HERO_BATCH_STORAGE_KEY, String(nextBatch));
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
    setBatchIndex(nextBatch);
    setActiveSlideIndex(0);
  }, [canRotateHeroBatches, totalHeroBatches]);

  useEffect(() => {
    if (!canRotateHeroBatches) {
      return;
    }

    if (!hasHandledMountBatchRef.current) {
      hasHandledMountBatchRef.current = true;
      try {
        const stored = window.sessionStorage.getItem(HERO_BATCH_STORAGE_KEY);
        if (stored === null) {
          window.sessionStorage.setItem(HERO_BATCH_STORAGE_KEY, '0');
          resolvedMountBatchRef.current = 0;
        } else {
          const parsed = Number.parseInt(stored, 10);
          const current =
            Number.isFinite(parsed) && parsed >= 0
              ? parsed % totalHeroBatches
              : 0;
          const nextBatch = (current + 1) % totalHeroBatches;
          window.sessionStorage.setItem(
            HERO_BATCH_STORAGE_KEY,
            String(nextBatch),
          );
          resolvedMountBatchRef.current = nextBatch;
        }
      } catch {
        resolvedMountBatchRef.current = 0;
      }
    }

    const targetBatch = resolvedMountBatchRef.current;
    if (targetBatch === null || targetBatch === 0) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      batchIndexRef.current = targetBatch;
      resolvedMountBatchRef.current = null;
      setBatchIndex(targetBatch);
      setActiveSlideIndex(0);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [canRotateHeroBatches, totalHeroBatches]);

  useEffect(() => {
    if (!canRotateHeroBatches) {
      return;
    }

    const intervalId = window.setInterval(
      advanceHeroBatch,
      HERO_ROTATION_INTERVAL_MS,
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [advanceHeroBatch, canRotateHeroBatches]);

  const slides: ResolvedHeroSlide[] = useMemo(() => {
    if (hasDynamicHeroPool && heroPool) {
      const normalizedBatch = batchIndex % totalHeroBatches;
      const startIndex = (normalizedBatch * HERO_BATCH_SIZE) % heroPool.length;
      const batchItems = Array.from(
        { length: HERO_BATCH_SIZE },
        (_, offset) => heroPool[(startIndex + offset) % heroPool.length],
      );

      return batchItems.map((item) => {
        const fallback = FORMAT_FALLBACK_VISUAL[item.formatKey];
        const formatLabel =
          item.formatKey === 'movie'
            ? t.common.formats.movie.toUpperCase()
            : item.formatKey === 'tv'
              ? t.common.formats.tv.toUpperCase()
              : t.common.formats.anime.toUpperCase();
        const numericScore = Number.parseFloat(item.score);
        const progressPct = Number.isFinite(numericScore)
          ? Math.min(100, Math.max(55, Math.round(numericScore * 10)))
          : 85;

        return {
          id: item.id,
          fallbackBackdropId: fallback.backdropId,
          fallbackVisualKey: fallback.visualKey,
          title: item.title,
          formatKey: item.formatKey,
          formatLabel,
          year: item.year,
          score: item.score,
          // Movies ('1 / 1') and uncounted trends ('Top') carry no episode count.
          progress:
            item.formatKey === 'movie' ||
            item.progress === '1 / 1' ||
            item.progress === 'Top'
              ? ''
              : item.progress,
          statusLabel: t.landing.heroShowcase.trendingLabel,
          source: item.source.toUpperCase(),
          synopsis: item.synopsis,
          posterUrl: item.posterUrl,
          backdropUrl: item.backdropUrl,
          progressPct,
        };
      });
    }

    return t.landing.heroShowcase.slides.map((slide) => {
      const mediaId = HERO_SLIDE_MEDIA_IDS[slide.id];
      const artwork = showcaseMedia?.[mediaId];
      const visual =
        CATALOG_CARD_VISUALS[mediaId] ?? CATALOG_CARD_VISUALS.frieren;

      return {
        id: slide.id,
        fallbackBackdropId: slide.id,
        fallbackVisualKey: mediaId,
        title: slide.title,
        formatKey: slide.formatKey,
        formatLabel: slide.formatLabel,
        year: slide.year,
        score: slide.score,
        progress: slide.progress,
        statusLabel: slide.statusLabel,
        source: slide.source,
        synopsis: slide.synopsis,
        posterUrl: artwork?.posterUrl ?? null,
        backdropUrl: artwork?.backdropUrl ?? null,
        progressPct: visual.progressPct,
      };
    });
  }, [
    batchIndex,
    hasDynamicHeroPool,
    heroPool,
    showcaseMedia,
    t.common.formats.anime,
    t.common.formats.movie,
    t.common.formats.tv,
    t.landing.heroShowcase.slides,
    t.landing.heroShowcase.trendingLabel,
    totalHeroBatches,
  ]);

  const slideCount = slides.length;
  const safeSlideIndex = activeSlideIndex < slideCount ? activeSlideIndex : 0;

  useEffect(() => {
    if (prefersReducedMotion || isHeroPaused || slideCount <= 1) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slideCount);
    }, HERO_AUTOPLAY_MS);

    return () => window.clearTimeout(timer);
  }, [
    activeSlideIndex,
    batchIndex,
    isHeroPaused,
    prefersReducedMotion,
    slideCount,
  ]);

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

  const activeSlide = slides[safeSlideIndex] ?? slides[0];
  const activeHeroVisual =
    CATALOG_CARD_VISUALS[activeSlide.fallbackVisualKey] ??
    CATALOG_CARD_VISUALS.frieren;

  const heroBackdropKey = `hero-backdrop:${activeSlide.id}`;
  const heroBackdropPosterKey = `hero-backdrop-poster:${activeSlide.id}`;
  const useHeroBackdrop =
    Boolean(activeSlide.backdropUrl) && !failedImages.has(heroBackdropKey);
  const useHeroPosterBackdrop =
    !useHeroBackdrop &&
    Boolean(activeSlide.posterUrl) &&
    !failedImages.has(heroBackdropPosterKey);
  const heroStageImageUrl = useHeroBackdrop
    ? activeSlide.backdropUrl
    : useHeroPosterBackdrop
      ? activeSlide.posterUrl
      : null;
  const heroStageImageErrorKey = useHeroBackdrop
    ? heroBackdropKey
    : heroBackdropPosterKey;

  const heroThumbKey = `hero-thumb:${activeSlide.id}`;
  const heroThumbUrl =
    activeSlide.posterUrl && !failedImages.has(heroThumbKey)
      ? activeSlide.posterUrl
      : null;

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % slideCount);
  };

  const catalogTabs: { key: FormatFilterKey; label: string }[] = [
    { key: 'all', label: t.common.formats.allShort },
    { key: 'movie', label: t.common.formats.movies },
    { key: 'tv', label: t.common.formats.tvPlural },
    { key: 'anime', label: t.common.formats.anime },
  ];

  const catalogSetStart = catalogSetIndex * CATALOG_SET_SIZE;
  const catalogSet = t.landing.catalogSection.items.slice(
    catalogSetStart,
    catalogSetStart + CATALOG_SET_SIZE,
  );
  const visibleCatalogItems =
    catalogFormat === 'all'
      ? catalogSet
      : catalogSet.filter((item) => item.formatKey === catalogFormat);

  const isCompactFiltered = visibleCatalogItems.length <= 2;

  return (
    <div className="relative flex min-h-screen w-full min-w-0 flex-1 flex-col overflow-x-clip bg-canvas text-ink">
      <header className="velvet-glass sticky top-0 z-30 border-b">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent-bright/45 to-transparent"
        />
        <div className="mx-auto flex h-16 w-full max-w-[1920px] items-center justify-between gap-1 px-2.5 sm:gap-3 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Koma"
              className="group inline-flex h-9 shrink-0 items-center"
            >
              <span className="inline-flex min-[400px]:hidden">
                <KomaLogo variant="mark" size="sm" />
              </span>
              <span className="hidden min-[400px]:inline-flex sm:hidden">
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

          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            <ThemeLocaleControls compact />
            {headerNavSlot}
          </div>
        </div>
      </header>

      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Full-Bleed Velvet Cinema Hero Stage */}
        <section
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          onFocusCapture={() => setIsHeroPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setIsHeroPaused(false);
            }
          }}
          className="relative flex min-h-[76vh] w-full flex-col justify-end overflow-hidden border-b border-line bg-canvas text-ink lg:min-h-[84vh] dark:bg-[#080705] dark:text-[#FFFFFA]"
        >
          {/* Crossfading Cinema Stage Backdrop with Ken Burns */}
          <div
            aria-hidden="true"
            className="hero-backdrop-mask pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden lg:w-[70%]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: CINEMA_EASE }}
                className="absolute inset-0"
              >
                {heroStageImageUrl ? (
                  <Image
                    src={heroStageImageUrl}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1024px) 70vw, 100vw"
                    className="animate-ken-burns object-cover object-center opacity-60 sm:opacity-70 lg:opacity-95 dark:opacity-65"
                    onError={() => markImageFailed(heroStageImageErrorKey)}
                  />
                ) : (
                  <div className="animate-ken-burns h-full w-full opacity-60 sm:opacity-70 lg:opacity-95 dark:opacity-100">
                    <HeroStageBackdrop slideId={activeSlide.fallbackBackdropId} />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/55 to-canvas/15 lg:from-canvas/85 lg:via-transparent lg:via-20% lg:to-transparent dark:from-[#080705] dark:via-transparent dark:to-[#080705]/55" />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 block dark:hidden"
            style={{
              backgroundImage:
                'radial-gradient(640px circle at 14% 28%, rgba(158, 43, 64, 0.08), transparent 60%)',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden dark:block"
            style={{
              backgroundImage:
                'radial-gradient(840px circle at 16% 24%, rgba(112, 38, 50, 0.46), transparent 62%), radial-gradient(720px circle at 84% 28%, rgba(145, 47, 64, 0.34), transparent 64%), radial-gradient(520px circle at 64% 84%, rgba(234, 179, 75, 0.08), transparent 62%)',
            }}
          />

          <div className="relative z-10 mx-auto flex w-full max-w-[1920px] flex-1 flex-col justify-end px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
            <div className="grid min-w-0 items-end gap-10 lg:grid-cols-12">
              <CinemaStagger
                immediate
                staggerChildren={0.08}
                className="min-w-0 space-y-6 lg:col-span-7 xl:col-span-6"
              >
                <CinemaStaggerItem y={12}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.3, ease: CINEMA_EASE }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 font-mono text-xs font-bold tabular-nums text-gold shadow-xs dark:border-[#EAB34B]/45 dark:bg-[#EAB34B]/15 dark:text-[#EAB34B]">
                        ★ {activeSlide.score}
                      </span>
                      <span
                        className={`inline-flex h-7 items-center rounded-full border px-3 font-mono text-[11px] font-bold tracking-wider backdrop-blur-md ${FORMAT_BADGE_HERO[activeSlide.formatKey]}`}
                      >
                        {activeSlide.formatLabel}
                      </span>
                      <span className="inline-flex h-7 items-center rounded-full border border-line bg-surface/90 px-3 font-mono text-[11px] font-semibold tabular-nums text-ink-secondary shadow-xs dark:border-[#40434E]/75 dark:bg-[#101014]/85 dark:text-[#B4B6C2]">
                        {activeSlide.year
                          ? `${activeSlide.year} · ${activeSlide.source}`
                          : activeSlide.source}
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </CinemaStaggerItem>

                <CinemaStaggerItem y={18} className="space-y-3.5">
                  <p className="hero-text-halo font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-bright dark:text-[#DF5B72]">
                    {t.landing.eyebrow}
                  </p>
                  <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl xl:text-[64px] xl:leading-[1.01] dark:text-[#FFFFFA]">
                    {t.landing.titleBefore}{' '}
                    <span className="bg-gradient-to-r from-[#9E2B40] via-[#BE2E49] to-[#B46E09] bg-clip-text text-transparent dark:from-[#DF5B72] dark:via-[#F28598] dark:to-[#EAB34B]">
                      {t.landing.titleAccent}
                    </span>
                    {t.landing.titleAfter}
                  </h1>
                  <p className="hero-text-halo max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base dark:text-[#B4B6C2]">
                    {t.landing.subtitle}
                  </p>
                </CinemaStaggerItem>

                <CinemaStaggerItem y={14} className="pt-1">
                  {heroCtaSlot}
                </CinemaStaggerItem>

                <CinemaStaggerItem y={12}>
                  <div className="grid max-w-lg grid-cols-[repeat(3,minmax(0,1fr))] gap-2.5 border-t border-line pt-5 sm:gap-4 dark:border-[#40434E]/45">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted dark:text-[#7B7E8C]">
                        {t.landing.metrics.sourcesLabel}
                      </p>
                      <p className="mt-1 truncate font-mono text-xs font-bold text-ink sm:text-sm dark:text-[#FFFFFA]">
                        {t.landing.metrics.sourcesValue}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted dark:text-[#7B7E8C]">
                        {t.landing.metrics.engineLabel}
                      </p>
                      <p className="mt-1 truncate font-mono text-xs font-bold text-ink sm:text-sm dark:text-[#FFFFFA]">
                        {t.landing.metrics.engineValue}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted dark:text-[#7B7E8C]">
                        {t.landing.metrics.identityLabel}
                      </p>
                      <p className="mt-1 truncate font-mono text-xs font-bold text-ink sm:text-sm dark:text-[#FFFFFA]">
                        {t.landing.metrics.identityValue}
                      </p>
                    </div>
                  </div>
                </CinemaStaggerItem>
              </CinemaStagger>

              {/* Right-side Featured Work Glass Card & Animated Slide Controls */}
              <CinemaReveal
                immediate
                delay={0.16}
                y={18}
                className="flex min-w-0 flex-col items-stretch justify-end gap-4 lg:col-span-5 lg:items-end xl:col-span-6"
              >
                <div className="w-full min-w-0 max-w-md rounded-2xl border border-[#8F9BB3] bg-white/95 p-4 text-ink shadow-[0_24px_56px_-14px_rgba(15,17,23,0.32)] backdrop-blur-xl sm:p-5 dark:border-white/20 dark:bg-[#101014]/82 dark:text-[#FFFFFA] dark:shadow-[inset_0_1px_0_rgba(255,255,250,0.12),0_22px_48px_-20px_rgba(0,0,0,0.8)]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-secondary dark:text-[#B4B6C2]">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent-bright dark:bg-[#DF5B72]" />
                      {t.landing.heroShowcase.featuredLabel}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-ink-muted dark:text-[#7B7E8C]">
                      {String(safeSlideIndex + 1).padStart(2, '0')} /{' '}
                      {String(slideCount).padStart(2, '0')}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35, ease: CINEMA_EASE }}
                      className="flex items-start gap-3.5"
                    >
                      <div
                        className={`relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-gradient-to-br shadow-md dark:border-white/15 dark:shadow-lg ${activeHeroVisual.gradient}`}
                      >
                        {heroThumbUrl ? (
                          <Image
                            src={heroThumbUrl}
                            alt={activeSlide.title}
                            fill
                            sizes="64px"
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
                              <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary dark:text-[#B4B6C2]">
                                {activeSlide.progress
                                  ? `${activeSlide.statusLabel} · ${activeSlide.progress}`
                                  : activeSlide.statusLabel}
                              </span>
                            </div>
                            <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl dark:text-[#FFFFFA]">
                              {activeSlide.title}
                            </h2>
                          </div>

                          <span className="inline-flex h-8 shrink-0 items-center rounded-lg border border-gold/40 bg-gold-soft px-2.5 font-mono text-xs font-bold tabular-nums text-gold dark:border-[#EAB34B]/45 dark:bg-[#EAB34B]/15 dark:text-[#EAB34B]">
                            ★ {activeSlide.score}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary sm:text-sm dark:text-[#B4B6C2]">
                          {activeSlide.synopsis}
                        </p>

                        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-subtle dark:bg-white/10">
                          <div
                            className={`h-full rounded-full ${
                              activeSlide.progressPct >= 100
                                ? 'bg-status-completed dark:bg-[#34D399]'
                                : 'bg-accent-bright dark:bg-[#DF5B72]'
                            }`}
                            style={{ width: `${activeSlide.progressPct}%` }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Slide Selectors with Animated Autoplay Progress Bar */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 dark:border-white/10">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {slides.map((slide, idx) => {
                        const isActive = idx === safeSlideIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            aria-label={`${t.landing.heroShowcase.selectSlideAriaPrefix}: ${slide.title}`}
                            aria-pressed={isActive}
                            onClick={() => setActiveSlideIndex(idx)}
                            className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${
                              isActive
                                ? 'w-8 bg-subtle sm:w-12 dark:bg-white/20'
                                : 'w-2 bg-subtle hover:bg-line-strong sm:w-3 dark:bg-white/20 dark:hover:bg-white/40'
                            }`}
                          >
                            {isActive ? (
                              prefersReducedMotion || isHeroPaused ? (
                                <span className="absolute inset-0 rounded-full bg-accent-bright dark:bg-[#DF5B72]" />
                              ) : (
                                <motion.span
                                  key={`progress-${batchIndex}-${safeSlideIndex}`}
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{
                                    duration: HERO_AUTOPLAY_MS / 1000,
                                    ease: 'linear',
                                  }}
                                  className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-accent-bright to-gold dark:from-[#DF5B72] dark:to-[#EAB34B]"
                                />
                              )
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canRotateHeroBatches ? (
                        <button
                          type="button"
                          onClick={advanceHeroBatch}
                          aria-label={t.landing.heroShowcase.refreshBatchAria}
                          title={t.landing.heroShowcase.refreshBatchAria}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface text-ink shadow-xs transition hover:border-accent-bright hover:bg-elevated active:scale-95 sm:h-9 sm:w-9 dark:border-white/15 dark:bg-[#181920]/90 dark:text-[#FFFFFA] dark:hover:border-[#DF5B72]/70 dark:hover:bg-[#232530]"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="h-4 w-4"
                          >
                            <path
                              d="M15.75 10a5.75 5.75 0 1 1-1.39-3.75M15.75 4.25v2.5h-2.5"
                              stroke="currentColor"
                              strokeWidth="1.75"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={handlePrevSlide}
                        aria-label={t.landing.heroShowcase.previousSlideAria}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface text-ink shadow-xs transition hover:border-accent-bright hover:bg-elevated active:scale-95 sm:h-9 sm:w-9 dark:border-white/15 dark:bg-[#181920]/90 dark:text-[#FFFFFA] dark:hover:border-[#DF5B72]/70 dark:hover:bg-[#232530]"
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
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface text-ink shadow-xs transition hover:border-accent-bright hover:bg-elevated active:scale-95 sm:h-9 sm:w-9 dark:border-white/15 dark:bg-[#181920]/90 dark:text-[#FFFFFA] dark:hover:border-[#DF5B72]/70 dark:hover:bg-[#232530]"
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
              </CinemaReveal>
            </div>
          </div>
        </section>

        {/* Main Asymmetric Section: Unified Catalog & Editorial Top Highlights */}
        <section className="mx-auto w-full max-w-[1920px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <div className="grid min-w-0 items-start gap-8 lg:grid-cols-12 xl:gap-10">
            {/* Left: Unified Catalog Grid */}
            <div className="min-w-0 space-y-6 lg:col-span-8 xl:col-span-9">
              <CinemaReveal className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                  className="velvet-surface no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl p-1"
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
                        className={`relative inline-flex h-8 shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-semibold leading-none whitespace-nowrap transition-colors ${
                          active
                            ? 'text-accent-ink'
                            : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {active ? (
                          <SlidingTabPill layoutId="landing-catalog-format-pill" />
                        ) : null}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </CinemaReveal>

              <motion.div
                layout
                transition={{ duration: 0.38, ease: CINEMA_EASE }}
                className={
                  isCompactFiltered
                    ? 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))]'
                    : 'grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:gap-4 xl:grid-cols-[repeat(6,minmax(0,1fr))]'
                }
              >
                <AnimatePresence mode="popLayout">
                  {visibleCatalogItems.map((card) => {
                    const visual =
                      CATALOG_CARD_VISUALS[card.id] ??
                      CATALOG_CARD_VISUALS[
                        FORMAT_FALLBACK_VISUAL[card.formatKey].visualKey
                      ];
                    const progressPct = getCatalogProgressPct(card.progress);
                    const posterKey = `catalog:${card.id}`;
                    const posterUrl =
                      showcaseMedia?.[card.id as ShowcaseMediaId]?.posterUrl ??
                      null;
                    const showRealPoster =
                      Boolean(posterUrl) && !failedImages.has(posterKey);

                    if (isCompactFiltered) {
                      return (
                        <motion.article
                          layout
                          key={card.id}
                          initial={{ opacity: 0, scale: 0.96, y: 8 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ duration: 0.32, ease: CINEMA_EASE }}
                          className="velvet-surface group @container relative flex min-w-0 items-stretch gap-4 rounded-2xl p-3.5 transition duration-300 hover:-translate-y-1 hover:border-accent-bright/55 sm:p-4"
                        >
                          <div
                            className={`relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-gradient-to-br sm:w-28 ${visual.gradient}`}
                          >
                            {showRealPoster && posterUrl ? (
                              <Image
                                src={posterUrl}
                                alt={card.title}
                                fill
                                sizes="(min-width: 640px) 112px, 96px"
                                className="object-cover transition duration-500 group-hover:scale-[1.06]"
                                onError={() => markImageFailed(posterKey)}
                              />
                            ) : (
                              <PosterArtworkSvg motif={visual.motif} />
                            )}
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex h-6 items-center gap-1 rounded-lg border border-gold/40 bg-gold-soft px-2 font-mono text-[11px] font-bold tabular-nums text-gold">
                                  ★ {card.score}
                                </span>
                                <span className="inline-flex h-6 items-center gap-1.5 rounded-lg border border-line bg-elevated px-2 font-mono text-[10px] font-semibold text-ink-secondary">
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT_CLASSES[card.formatKey]}`}
                                  />
                                  {card.formatLabel}
                                </span>
                              </div>

                              <h3 className="truncate font-display text-lg font-extrabold tracking-tight text-ink">
                                {card.title}
                              </h3>

                              <p className="font-mono text-xs tabular-nums text-ink-muted">
                                {card.year} · {card.statusLabel}
                              </p>
                            </div>

                            <div className="mt-4 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-ink-secondary">
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`h-2 w-2 rounded-full ${STATUS_DOT_CLASSES[card.statusKey]}`}
                                  />
                                  {card.statusLabel}
                                </span>
                                <span className="font-semibold text-ink">
                                  {card.progress}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                                <div
                                  className={`h-full rounded-full ${
                                    card.statusKey === 'completed'
                                      ? 'bg-status-completed'
                                      : 'bg-accent-bright'
                                  }`}
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <CatalogCardDetails
                            card={card}
                            variant="row"
                            ariaPrefix={
                              t.landing.catalogSection.detailsAriaPrefix
                            }
                          />
                        </motion.article>
                      );
                    }

                    return (
                      <motion.article
                        layout
                        key={card.id}
                        initial={{ opacity: 0, scale: 0.96, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.32, ease: CINEMA_EASE }}
                        className="group flex min-w-0 flex-col gap-2.5"
                      >
                        <div
                          className={`@container relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-gradient-to-br shadow-[inset_0_1px_0_rgba(255,255,250,0.08)] transition duration-300 group-hover:-translate-y-1.5 group-hover:border-accent-bright/65 group-hover:shadow-[0_18px_36px_-14px_rgba(145,47,64,0.38)] ${visual.gradient}`}
                        >
                          {showRealPoster && posterUrl ? (
                            <Image
                              src={posterUrl}
                              alt={card.title}
                              fill
                              sizes="(min-width: 1280px) 14vw, (min-width: 640px) 30vw, 48vw"
                              className="object-cover transition duration-500 ease-out group-hover:scale-[1.05]"
                              onError={() => markImageFailed(posterKey)}
                            />
                          ) : (
                            <PosterArtworkSvg motif={visual.motif} />
                          )}

                          <div className="absolute inset-x-2 top-2 z-10 flex items-center justify-between gap-1">
                            <span className="inline-flex h-6 items-center gap-1 rounded-lg border border-[#EAB34B]/45 bg-black/75 px-2 font-mono text-[11px] font-bold tabular-nums text-[#EAB34B] backdrop-blur-md">
                              ★ {card.score}
                            </span>
                            <span
                              className={`inline-flex h-6 items-center rounded-lg border bg-black/75 px-1.5 text-[10px] font-semibold backdrop-blur-md ${FORMAT_BADGE_OVERLAY[card.formatKey]}`}
                            >
                              {card.formatLabel}
                            </span>
                          </div>

                          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/92 via-black/50 to-transparent px-2.5 pb-2.5 pt-9">
                            <div className="flex min-w-0 items-center justify-between gap-1.5 font-mono text-[10px] font-medium tabular-nums text-[#FFFFFA]/90">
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
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>

                          <CatalogCardDetails
                            card={card}
                            ariaPrefix={
                              t.landing.catalogSection.detailsAriaPrefix
                            }
                          />
                        </div>

                        <div className="space-y-1 px-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[card.statusKey]}`}
                            />
                            <h3 className="truncate font-display text-sm font-semibold text-ink transition-colors group-hover:text-accent-bright">
                              {card.title}
                            </h3>
                          </div>
                          <p className="truncate font-mono text-[11px] tabular-nums text-ink-muted">
                            {card.formatLabel} · {card.year}
                          </p>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Right: Top Highlights Editorial Panel */}
            <CinemaReveal
              delay={0.1}
              className="min-w-0 lg:col-span-4 xl:col-span-3"
            >
              <aside className="velvet-surface min-w-0 rounded-2xl p-4 sm:p-5">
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
                      <p className="font-mono text-[10px] leading-snug text-ink-muted">
                        {t.landing.catalogSection.rankingSubtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg border border-gold/35 bg-gold-soft px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap text-gold">
                    {t.landing.showcase.avgBadge}
                  </span>
                </div>

                <ol className="mt-3 space-y-1.5">
                  {t.landing.catalogSection.ranking.map((item) => {
                    const isFirst = item.rank === '1';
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
                    const details = t.landing.catalogSection.items.find(
                      (card) => card.id === mediaId,
                    );

                    return (
                      <li
                        key={item.rank}
                        className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 lg:max-[1439px]:gap-2 lg:max-[1439px]:px-1.5 transition duration-200 hover:z-30 hover:translate-x-1 focus-within:z-30 ${
                          isFirst
                            ? 'border border-gold/30 bg-gold-soft/45'
                            : 'border border-transparent hover:border-line hover:bg-elevated/55'
                        }`}
                      >
                        <span
                          className={`w-7 shrink-0 text-center font-display text-xl font-extrabold leading-none tabular-nums lg:max-[1439px]:w-5 lg:max-[1439px]:text-sm ${
                            isFirst ? 'text-gold' : 'text-ink-muted/65'
                          }`}
                        >
                          0{item.rank}
                        </span>

                        <div
                          className={`relative aspect-[2/3] w-9 shrink-0 overflow-hidden lg:max-[1439px]:w-7 rounded-md border border-line bg-elevated bg-gradient-to-br shadow-xs ${visual.gradient}`}
                        >
                          {showThumb && posterUrl ? (
                            <Image
                              src={posterUrl}
                              alt={item.title}
                              fill
                              sizes="36px"
                              className="object-cover transition duration-300 group-hover:scale-105"
                              onError={() => markImageFailed(thumbKey)}
                            />
                          ) : (
                            <PosterArtworkSvg motif={visual.motif} />
                          )}
                        </div>

                        <div className="@container min-w-0 flex-1 space-y-0.5">
                          <p className="line-clamp-2 font-display text-sm font-bold leading-tight text-ink">
                            {item.title}
                          </p>
                          <div className="flex flex-col text-[11px] text-ink-secondary @[10rem]:flex-row @[10rem]:items-center @[10rem]:gap-1.5">
                            <span className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[item.formatKey]}`}
                              />
                              <span className="whitespace-nowrap">
                                {item.formatLabel}
                              </span>
                            </span>
                            <span className="hidden text-ink-muted @[10rem]:inline">
                              ·
                            </span>
                            <span className="font-mono whitespace-nowrap tabular-nums text-ink-muted">
                              {item.progress}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`inline-flex h-7 shrink-0 items-center rounded-lg border px-2 font-mono text-xs font-bold tabular-nums lg:max-[1439px]:px-1 lg:max-[1439px]:text-[11px] ${
                            isFirst
                              ? 'border-gold/45 bg-gold-soft text-gold'
                              : 'border-gold/25 bg-gold-soft/60 text-gold'
                          }`}
                        >
                          ★ {item.score}
                        </span>

                        {details ? (
                          <RankingRowDetails
                            card={details}
                            score={item.score}
                            ariaPrefix={
                              t.landing.catalogSection.detailsAriaPrefix
                            }
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </aside>
            </CinemaReveal>
          </div>
        </section>

        {/* Interactive Visual Bento Section (4 Pillars) */}
        <section className="border-t border-line bg-surface/35">
          <div className="mx-auto w-full max-w-[1920px] px-4 py-14 sm:px-6 sm:py-18 lg:px-10">
            <CinemaReveal className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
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
            </CinemaReveal>

            <CinemaStagger className="mt-8 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))]">
              {t.landing.pillarsSection.items.map((pillar) => (
                <CinemaStaggerItem key={pillar.number} className="flex min-w-0">
                  <article className="velvet-surface group flex w-full min-w-0 flex-col justify-between rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-accent-bright/45">
                    <div>
                      <div className="mb-3.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-accent-bright">
                          {pillar.number}
                        </span>
                        <span className="rounded-lg border border-line bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                          {pillar.tag}
                        </span>
                      </div>

                      <BentoPillarPreview
                        pillarNumber={pillar.number}
                        demoEpisode={demoEpisode}
                        onIncrementEpisode={() =>
                          setDemoEpisode((prev) => (prev >= 19 ? 14 : prev + 1))
                        }
                      />

                      <h3 className="font-display text-base font-bold leading-snug text-ink">
                        {pillar.title}
                      </h3>

                      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                        {pillar.description}
                      </p>
                    </div>

                    <p className="mt-5 border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
                      {pillar.footnote}
                    </p>
                  </article>
                </CinemaStaggerItem>
              ))}
            </CinemaStagger>
          </div>
        </section>

        {/* Final Cinematographic CTA Banner */}
        <section className="mx-auto w-full max-w-[1920px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
          <CinemaReveal>
            <div className="velvet-surface relative overflow-hidden rounded-3xl px-5 py-12 text-center sm:px-12 sm:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'radial-gradient(640px circle at 20% 20%, rgba(145, 47, 64, 0.22), transparent 62%), radial-gradient(560px circle at 82% 80%, rgba(234, 179, 75, 0.13), transparent 62%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold/55 to-transparent"
              />
              <div className="relative mx-auto max-w-2xl space-y-4">
                <span className="inline-flex h-7 items-center rounded-full border border-accent/40 bg-accent-soft px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-bright">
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
          </CinemaReveal>
        </section>
      </main>

      <footer className="border-t border-line bg-surface/50 py-6">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col items-center justify-between gap-3 px-4 text-center text-xs text-ink-muted sm:flex-row sm:px-6 sm:text-left lg:px-10">
          <div className="inline-flex items-center gap-3 font-medium text-ink-secondary">
            <KomaLogo variant="full" size="sm" />
            <span
              className="hidden text-line-strong sm:inline"
              aria-hidden="true"
            >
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
