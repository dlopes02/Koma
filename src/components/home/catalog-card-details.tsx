'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CatalogPreviewCardCopy } from '@/lib/i18n/types';

interface CatalogCardDetailsProps {
  card: CatalogPreviewCardCopy;
  ariaPrefix: string;
}

interface RankingRowDetailsProps extends CatalogCardDetailsProps {
  score: string;
}

/**
 * `cover` sits on a 2:3 poster: type scales with its width (`cqw`) so the
 * content fills it at every grid size. `row` is the short, wide card of the
 * filtered views, with fixed sizes.
 */
const CARD_DETAILS_STYLES = {
  cover: {
    panel: 'p-[clamp(8px,6.5cqw,18px)]',
    body: 'justify-between gap-[clamp(3px,3cqw,10px)]',
    heading: 'space-y-[clamp(2px,2cqw,6px)]',
    title:
      'line-clamp-2 text-[length:clamp(13px,10cqw,24px)] font-extrabold leading-[1.1]',
    meta: 'text-[length:clamp(10px,6.2cqw,14px)]',
    genres:
      'line-clamp-2 hidden text-[length:clamp(10px,6.2cqw,14px)] @[10rem]:[display:-webkit-box]',
    middle: 'flex-1',
    synopsis:
      'line-clamp-[9] text-[length:clamp(10.5px,7.2cqw,16px)] leading-[1.32]',
    credit:
      'line-clamp-2 hidden pt-[clamp(4px,3cqw,10px)] text-[length:clamp(10px,5.6cqw,13px)] @[10rem]:[display:-webkit-box]',
  },
  row: {
    panel: 'p-3',
    body: 'justify-center gap-1',
    heading: 'space-y-0.5',
    title:
      'line-clamp-1 text-base font-extrabold leading-tight @[32rem]:text-xl',
    meta: 'text-[11px] @[32rem]:text-[13px]',
    genres: 'line-clamp-1 text-[11px] @[32rem]:text-[13px]',
    middle: 'flex-none',
    synopsis:
      'line-clamp-4 text-xs leading-[1.35] @[26rem]:text-[13px] @[32rem]:text-[15px]',
    credit:
      'line-clamp-1 hidden pt-1 text-[11px] @[17rem]:[display:-webkit-box] @[32rem]:text-xs',
  },
} as const;

/**
 * Tap state for a details panel. Hover and keyboard focus are handled by CSS;
 * this only keeps the panel open on touch screens.
 */
function usePinnedPanel() {
  const [isPinned, setIsPinned] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isPinned) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!triggerRef.current?.contains(event.target as Node)) {
        setIsPinned(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isPinned]);

  const triggerProps = {
    ref: triggerRef,
    type: 'button' as const,
    'aria-expanded': isPinned,
    'aria-controls': panelId,
    onClick: () => setIsPinned((previous) => !previous),
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === 'mouse') {
        setIsPinned(false);
      }
    },
    onBlur: () => setIsPinned(false),
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Escape') {
        setIsPinned(false);
        event.currentTarget.blur();
      }
    },
    className:
      'absolute inset-0 z-30 cursor-default rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-bright',
  };

  return { isPinned, panelId, triggerProps };
}

const PANEL_HIDDEN_CLASSES =
  'invisible opacity-0 group-hover:visible group-hover:opacity-100 group-has-focus-visible:visible group-has-focus-visible:opacity-100';

/**
 * Details layer covering a landing catalog card. The parent must be `relative`,
 * `group` and `@container`.
 */
export function CatalogCardDetails({
  card,
  ariaPrefix,
  variant = 'cover',
}: CatalogCardDetailsProps & { variant?: keyof typeof CARD_DETAILS_STYLES }) {
  const { isPinned, panelId, triggerProps } = usePinnedPanel();
  const styles = CARD_DETAILS_STYLES[variant];

  return (
    <>
      <div
        id={panelId}
        className={`pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit] bg-black/[0.94] text-left text-[#FFFFFA] backdrop-blur-sm transition-all duration-300 ease-out motion-reduce:transition-none ${styles.panel} ${
          isPinned ? 'visible opacity-100' : PANEL_HIDDEN_CLASSES
        }`}
      >
        <div
          className={`flex h-full flex-col transition-transform duration-300 ease-out motion-reduce:transition-none ${styles.body} ${
            isPinned
              ? 'translate-y-0'
              : 'translate-y-4 group-hover:translate-y-0 group-has-focus-visible:translate-y-0'
          }`}
        >
          <div className={styles.heading}>
            <p className={`font-display tracking-tight ${styles.title}`}>
              {card.title}
            </p>

            <p
              className={`flex flex-wrap items-center gap-x-1.5 font-mono font-semibold leading-snug tabular-nums text-[#FFFFFA]/80 ${styles.meta}`}
            >
              <span className="text-[#EAB34B]">★ {card.score}</span>
              <span>{card.year}</span>
              <span>{card.runtime}</span>
            </p>

            <p
              className={`font-semibold leading-snug text-[#F28598] ${styles.genres}`}
            >
              {card.genres}
            </p>
          </div>

          <div
            className={`flex min-h-0 flex-col justify-center overflow-hidden ${styles.middle}`}
          >
            <p className={`text-[#FFFFFA]/95 ${styles.synopsis}`}>
              {card.synopsis}
            </p>
          </div>

          <p
            className={`border-t border-white/15 leading-snug text-[#FFFFFA]/70 ${styles.credit}`}
          >
            {card.credit}
          </p>
        </div>
      </div>

      <button {...triggerProps} aria-label={`${ariaPrefix} ${card.title}`} />
    </>
  );
}

/**
 * Floating details card for a Top Highlights row: beside the row on wide
 * screens, below it otherwise. The parent must be `relative` and `group`.
 */
export function RankingRowDetails({
  card,
  score,
  ariaPrefix,
}: RankingRowDetailsProps) {
  const { isPinned, panelId, triggerProps } = usePinnedPanel();

  return (
    <>
      <div
        id={panelId}
        className={`pointer-events-none absolute inset-x-0 top-full z-20 mt-1.5 space-y-2 rounded-xl border border-white/15 bg-black/[0.96] p-4 text-left text-[#FFFFFA] shadow-[0_22px_48px_-16px_rgba(0,0,0,0.7)] transition-all duration-300 ease-out motion-reduce:transition-none lg:inset-x-auto lg:top-1/2 lg:right-full lg:mt-0 lg:mr-3 lg:w-72 lg:-translate-y-1/2 ${
          isPinned
            ? 'visible opacity-100 lg:translate-x-0'
            : `${PANEL_HIDDEN_CLASSES} lg:translate-x-2 lg:group-hover:translate-x-0 lg:group-has-focus-visible:translate-x-0`
        }`}
      >
        <p className="font-display text-base font-extrabold leading-tight tracking-tight">
          {card.title}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 font-mono text-xs font-semibold tabular-nums text-[#FFFFFA]/80">
          <span className="text-[#EAB34B]">★ {score}</span>
          <span>{card.year}</span>
          <span>{card.runtime}</span>
        </p>
        <p className="text-xs font-semibold text-[#F28598]">{card.genres}</p>
        <p className="text-[13px] leading-relaxed text-[#FFFFFA]/95">
          {card.synopsis}
        </p>
        <p className="border-t border-white/15 pt-2 text-xs text-[#FFFFFA]/70">
          {card.credit}
        </p>
      </div>

      <button {...triggerProps} aria-label={`${ariaPrefix} ${card.title}`} />
    </>
  );
}
