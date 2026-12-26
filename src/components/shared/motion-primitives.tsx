'use client';

import { MotionConfig, motion, type Variants } from 'framer-motion';
import { useId, type ReactNode } from 'react';

export const CINEMA_EASE = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
} as const;

export const SPRING_MODAL = {
  type: 'spring',
  stiffness: 360,
  damping: 30,
} as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.35, ease: CINEMA_EASE }}
    >
      {children}
    </MotionConfig>
  );
}

interface CinemaRevealProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
  immediate?: boolean;
  className?: string;
}

export function CinemaReveal({
  children,
  delay = 0,
  duration = 0.5,
  y = 16,
  immediate = false,
  className,
}: CinemaRevealProps) {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration, delay, ease: CINEMA_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration, delay, ease: CINEMA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CinemaStaggerProps {
  children: ReactNode;
  delayChildren?: number;
  staggerChildren?: number;
  immediate?: boolean;
  className?: string;
}

export function CinemaStagger({
  children,
  delayChildren = 0.04,
  staggerChildren = 0.07,
  immediate = false,
  className,
}: CinemaStaggerProps) {
  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren,
        staggerChildren,
      },
    },
  };

  if (immediate) {
    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CinemaStaggerItemProps {
  children: ReactNode;
  y?: number;
  className?: string;
}

export function CinemaStaggerItem({
  children,
  y = 16,
  className,
}: CinemaStaggerItemProps) {
  const itemVariants: Variants = {
    hidden: { opacity: 0, y },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.48,
        ease: CINEMA_EASE,
      },
    },
  };

  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}

interface SlidingTabPillProps {
  layoutId: string;
  className?: string;
}

export function SlidingTabPill({
  layoutId,
  className = 'absolute inset-0 rounded-xl bg-accent shadow-xs',
}: SlidingTabPillProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={SPRING_SNAPPY}
      aria-hidden="true"
      className={className}
    />
  );
}

interface EmptyStateArtProps {
  variant?: 'frame' | 'profile' | 'error';
  className?: string;
}

export function EmptyStateArt({
  variant = 'frame',
  className = 'h-24 w-24',
}: EmptyStateArtProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const plateGradId = `koma-empty-plate-${safeId}`;
  const glowGradId = `koma-empty-glow-${safeId}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id={plateGradId}
          x1="14"
          y1="14"
          x2="106"
          y2="106"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--accent-deep)" stopOpacity="0.06" />
        </linearGradient>
        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft ambient halo */}
      <circle cx="60" cy="60" r="50" fill={`url(#${glowGradId})`} />

      {/* Outer chamfered cinema plate echoing KomaLogo geometry */}
      <path
        d="M28 16H88L104 32V88C104 96.8366 96.8366 104 88 104H32L16 88V28C16 21.3726 21.3726 16 28 16Z"
        fill={`url(#${plateGradId})`}
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />

      {/* Inner cinema aperture border */}
      <path
        d="M32 24H84L96 36V84C96 90.6274 90.6274 96 84 96H36L24 84V32C24 27.5817 27.5817 24 32 24Z"
        stroke="var(--accent-bright)"
        strokeOpacity="0.4"
        strokeWidth="1.2"
        strokeDasharray={variant === 'error' ? '4 4' : undefined}
      />

      {/* Sprocket perforations along left/right edges */}
      <g fill="var(--ink-muted)" fillOpacity="0.45">
        <rect x="28" y="38" width="4" height="7" rx="1.5" />
        <rect x="28" y="56.5" width="4" height="7" rx="1.5" />
        <rect x="28" y="75" width="4" height="7" rx="1.5" />
        <rect x="88" y="38" width="4" height="7" rx="1.5" />
        <rect x="88" y="56.5" width="4" height="7" rx="1.5" />
        <rect x="88" y="75" width="4" height="7" rx="1.5" />
      </g>

      {variant === 'profile' ? (
        <>
          <circle
            cx="60"
            cy="50"
            r="10"
            stroke="var(--ink-primary)"
            strokeOpacity="0.82"
            strokeWidth="1.8"
          />
          <path
            d="M42 78C44.5 68.5 51.5 64 60 64C68.5 64 75.5 68.5 78 78"
            stroke="var(--ink-primary)"
            strokeOpacity="0.82"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="44"
            y1="40"
            x2="76"
            y2="76"
            stroke="var(--accent-bright)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      ) : variant === 'error' ? (
        <>
          <path
            d="M60 40L79 74H41L60 40Z"
            stroke="var(--accent-bright)"
            strokeWidth="1.8"
            strokeLinejoin="round"
            fill="var(--accent-soft)"
          />
          <line
            x1="60"
            y1="52"
            x2="60"
            y2="62"
            stroke="var(--ink-primary)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="60" cy="67.5" r="1.4" fill="var(--ink-primary)" />
        </>
      ) : (
        <>
          {/* Center missing-frame viewfinder */}
          <path
            d="M44 46V40H50M70 40H76V46M76 74V80H70M50 80H44V74"
            stroke="var(--ink-primary)"
            strokeOpacity="0.82"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="46"
            y1="74"
            x2="74"
            y2="46"
            stroke="var(--accent-bright)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="60"
            r="5"
            fill="var(--bg-surface)"
            stroke="var(--gold)"
            strokeWidth="1.6"
          />
        </>
      )}

      {/* Signature 4-point Champagne Gold spark matching KomaLogo */}
      <path
        d="M92 14Q92 22 100 22Q92 22 92 30Q92 22 84 22Q92 22 92 14Z"
        fill="var(--gold)"
      />
    </svg>
  );
}
