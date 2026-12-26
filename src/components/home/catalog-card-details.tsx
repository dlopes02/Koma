'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CatalogPreviewCardCopy } from '@/lib/i18n/types';

interface CatalogCardDetailsProps {
  card: CatalogPreviewCardCopy;
  ariaPrefix: string;
}

/**
 * Details layer for a landing catalog card. The parent must be `relative`,
 * `group` and `@container`. Opens on hover and keyboard focus through CSS,
 * and on tap through local state for touch screens.
 */
export function CatalogCardDetails({
  card,
  ariaPrefix,
}: CatalogCardDetailsProps) {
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

  return (
    <>
      <div
        id={panelId}
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-end overflow-hidden rounded-[inherit] bg-gradient-to-t from-black/[0.97] via-black/[0.93] to-black/80 p-2.5 text-left text-[#FFFFFA] backdrop-blur-sm transition-all duration-300 ease-out motion-reduce:transition-none @[12rem]:p-3 @[20rem]:justify-center @[20rem]:p-4 ${
          isPinned
            ? 'visible opacity-100'
            : 'invisible opacity-0 group-hover:visible group-hover:opacity-100 group-has-focus-visible:visible group-has-focus-visible:opacity-100'
        }`}
      >
        <div
          className={`min-h-0 space-y-1.5 transition-transform duration-300 ease-out motion-reduce:transition-none ${
            isPinned
              ? 'translate-y-0'
              : 'translate-y-4 group-hover:translate-y-0 group-has-focus-visible:translate-y-0'
          }`}
        >
          <p className="line-clamp-2 font-display text-[13px] font-bold leading-tight tracking-tight @[12rem]:text-sm @[20rem]:text-base">
            {card.title}
          </p>

          <p className="flex flex-wrap items-center gap-x-1.5 font-mono text-[10px] font-semibold leading-snug tabular-nums text-[#FFFFFA]/75">
            <span className="text-[#EAB34B]">★ {card.score}</span>
            <span>{card.year}</span>
            <span>{card.runtime}</span>
          </p>

          <p className="hidden text-[10px] font-semibold leading-snug text-[#F28598] @[12rem]:block">
            {card.genres}
          </p>

          <p className="line-clamp-6 text-[11px] leading-snug text-[#FFFFFA]/90 @[20rem]:line-clamp-3 @[20rem]:text-xs">
            {card.synopsis}
          </p>

          <p className="hidden border-t border-white/15 pt-1.5 text-[10px] leading-snug text-[#FFFFFA]/65 @[12rem]:block">
            {card.credit}
          </p>
        </div>
      </div>

      <button
        ref={triggerRef}
        type="button"
        aria-label={`${ariaPrefix} ${card.title}`}
        aria-expanded={isPinned}
        aria-controls={panelId}
        onClick={() => setIsPinned((previous) => !previous)}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            setIsPinned(false);
          }
        }}
        onBlur={() => setIsPinned(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setIsPinned(false);
            event.currentTarget.blur();
          }
        }}
        className="absolute inset-0 z-30 cursor-default rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-bright"
      />
    </>
  );
}
