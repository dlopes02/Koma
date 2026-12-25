'use client';

import { useId } from 'react';

export type KomaLogoVariant = 'full' | 'mark' | 'wordmark';
export type KomaLogoSize = 'sm' | 'md' | 'lg';
export type KomaLogoSurface = 'auto' | 'dark';

interface KomaMarkProps {
  size?: KomaLogoSize;
  className?: string;
}

interface KomaLogoProps {
  variant?: KomaLogoVariant;
  size?: KomaLogoSize;
  showTagline?: boolean;
  surface?: KomaLogoSurface;
  className?: string;
}

const MARK_DIMENSIONS: Record<KomaLogoSize, { px: number; cls: string }> = {
  sm: { px: 28, cls: 'h-7 w-7' },
  md: { px: 32, cls: 'h-8 w-8' },
  lg: { px: 40, cls: 'h-10 w-10' },
};

const WORDMARK_CLASSES: Record<
  KomaLogoSize,
  { gap: string; text: string; spark: string }
> = {
  sm: {
    gap: 'gap-2',
    text: 'text-[15px]',
    spark: 'h-2.5 w-2.5 -mt-1.5',
  },
  md: {
    gap: 'gap-2.5',
    text: 'text-[18px]',
    spark: 'h-3 w-3 -mt-2',
  },
  lg: {
    gap: 'gap-3',
    text: 'text-[22px]',
    spark: 'h-3.5 w-3.5 -mt-2.5',
  },
};

export function KomaMark({ size = 'md', className = '' }: KomaMarkProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bgGradientId = `koma-bg-${safeId}`;
  const sheenGradientId = `koma-sheen-${safeId}`;
  const dim = MARK_DIMENSIONS[size];

  return (
    <svg
      aria-hidden="true"
      width={dim.px}
      height={dim.px}
      viewBox="0 0 40 40"
      fill="none"
      className={`${dim.cls} shrink-0 transition duration-300 group-hover:drop-shadow-[0_0_10px_rgba(223,91,114,0.45)] ${className}`}
    >
      <defs>
        <linearGradient
          id={bgGradientId}
          x1="3"
          y1="2"
          x2="37"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#A9394C" />
          <stop offset="52%" stopColor="#912F40" />
          <stop offset="100%" stopColor="#631F2B" />
        </linearGradient>
        <linearGradient
          id={sheenGradientId}
          x1="4"
          y1="2"
          x2="24"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFA" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFA" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Asymmetric chamfered cinema-frame plate */}
      <path
        d="M10 2H31L38 9V30C38 34.4183 34.4183 38 30 38H9L2 31V10C2 5.58172 5.58172 2 10 2Z"
        fill={`url(#${bgGradientId})`}
      />

      {/* Subtle diagonal velvet sheen */}
      <path
        d="M10 2H31L38 9V17L16 38H9L2 31V10C2 5.58172 5.58172 2 10 2Z"
        fill={`url(#${sheenGradientId})`}
      />

      {/* Crisp translucent inner aperture border */}
      <path
        d="M10.4 3.4H30.3L36.6 9.7V29.6C36.6 33.466 33.466 36.6 29.6 36.6H9.7L3.4 30.3V10.4C3.4 6.53401 6.53401 3.4 10.4 3.4Z"
        stroke="#FFFFFA"
        strokeOpacity="0.24"
        strokeWidth="1"
      />

      {/* Kinetic K monogram: chamfered film stem + play-prism diagonal arms */}
      <path
        d="M9.8 12.4L11.8 10.4H15.2V29.6H9.8V12.4Z"
        fill="#FFFFFA"
      />
      <path
        d="M17 20L24.8 10.4H30.2L22.6 19.9L30.4 29.6H24.8L17 20Z"
        fill="#FFFFFA"
      />

      {/* Signature 4-point Champagne Gold spark */}
      <path
        d="M32.8 2.6Q32.8 7.2 37.4 7.2Q32.8 7.2 32.8 11.8Q32.8 7.2 28.2 7.2Q32.8 7.2 32.8 2.6Z"
        fill="#EAB34B"
        className="origin-[32.8px_7.2px] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
      />
    </svg>
  );
}

export function KomaLogo({
  variant = 'full',
  size = 'md',
  showTagline = false,
  surface = 'auto',
  className = '',
}: KomaLogoProps) {
  const styles = WORDMARK_CLASSES[size];

  if (variant === 'mark') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center ${className}`}
      >
        <KomaMark size={size} />
      </span>
    );
  }

  const primaryTone = surface === 'dark' ? 'text-[#FFFFFA]' : 'text-ink';
  const accentTone =
    surface === 'dark' ? 'text-[#DF5B72]' : 'text-accent-bright';
  const taglineTone =
    surface === 'dark' ? 'text-[#B4B6C2]/75' : 'text-ink-muted';

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap leading-none select-none ${styles.gap} ${className}`}
    >
      {variant === 'full' ? <KomaMark size={size} /> : null}

      <span className="flex flex-col justify-center">
        <span
          className={`inline-flex items-start font-display font-extrabold uppercase tracking-[-0.04em] leading-none ${styles.text}`}
        >
          <span className={primaryTone}>KO</span>
          <span className={accentTone}>MA</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="none"
            className={`ml-0.5 shrink-0 text-[#EAB34B] transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110 ${styles.spark}`}
          >
            <path
              d="M6 0.5Q6 6 11.5 6Q6 6 6 11.5Q6 6 0.5 6Q6 6 6 0.5Z"
              fill="currentColor"
            />
          </svg>
        </span>

        {showTagline ? (
          <span
            className={`mt-1 font-mono text-[8px] font-semibold uppercase tracking-[0.26em] leading-none ${taglineTone}`}
          >
            CINEMA · SERIES · ANIME
          </span>
        ) : null}
      </span>
    </span>
  );
}
