'use client';

import Image from 'next/image';
import { useState } from 'react';
import { EntryDetailModal } from '@/components/library/entry-detail-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import {
  CinemaStagger,
  CinemaStaggerItem,
} from '@/components/shared/motion-primitives';
import type { MediaType, UserEntryDTO } from '@/types/media';

interface ProfileHighlightsStripProps {
  highlights: UserEntryDTO[];
}

const FORMAT_DOT_CLASSES: Record<MediaType, string> = {
  movie: 'bg-format-movie',
  tv: 'bg-format-tv',
  anime: 'bg-format-anime',
};

export function ProfileHighlightsStrip({
  highlights,
}: ProfileHighlightsStripProps) {
  const { t } = useI18n();
  const [selectedHighlight, setSelectedHighlight] =
    useState<UserEntryDTO | null>(null);

  if (highlights.length === 0) {
    return null;
  }

  const typeLabels: Record<MediaType, string> = {
    movie: t.common.formats.movie,
    tv: t.common.formats.tv,
    anime: t.common.formats.anime,
  };

  return (
    <section
      aria-label={t.publicProfile.highlights.title}
      className="min-w-0 space-y-4"
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-5 w-1 shrink-0 rounded-full bg-gold"
          />
          <h2 className="truncate font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {t.publicProfile.highlights.title}
          </h2>
          <span className="hidden shrink-0 rounded-full border border-gold/30 bg-gold-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-gold sm:inline-flex">
            {t.publicProfile.highlights.eyebrow}
          </span>
        </div>
        <p className="text-xs text-ink-secondary">
          {t.publicProfile.highlights.subtitle}
        </p>
      </div>

      <CinemaStagger
        staggerChildren={0.08}
        className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-3.5 sm:gap-5 lg:grid-cols-[repeat(4,minmax(0,1fr))]"
      >
        {highlights.slice(0, 4).map((entry, index) => {
          const rank = index + 1;
          const rankLabel = `#0${rank}`;
          const isTopOne = rank === 1;
          const hasReview = Boolean(
            entry.review && entry.review.trim().length > 0,
          );

          return (
            <CinemaStaggerItem key={entry.id} y={18} className="min-w-0">
              <button
                type="button"
                onClick={() => setSelectedHighlight(entry)}
                aria-label={`${t.publicProfile.highlights.openAriaPrefix} ${entry.media.title}`}
                className="group flex w-full min-w-0 flex-col gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                <div
                  className={`relative aspect-[2/3] w-full overflow-hidden rounded-2xl border bg-surface transition-all duration-300 group-hover:-translate-y-1 ${
                    isTopOne
                      ? 'border-[#EAB34B]/55 shadow-[0_18px_40px_-20px_rgba(234,179,75,0.45)] group-hover:border-[#EAB34B]'
                      : 'border-line/80 shadow-xs group-hover:border-accent-bright/55 group-hover:shadow-[0_18px_36px_-18px_rgba(0,0,0,0.6)]'
                  }`}
                >
                  {entry.media.posterUrl ? (
                    <Image
                      src={entry.media.posterUrl}
                      alt={entry.media.title}
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 32vw, 25vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-elevated to-subtle p-4 text-center font-display text-xs font-semibold text-ink-muted">
                      {t.publicProfile.highlights.noPoster}
                    </div>
                  )}

                  {/* Top Rank & Score Seals */}
                  <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex h-7 items-center rounded-full border px-2.5 font-mono text-xs font-extrabold leading-none tracking-tight backdrop-blur-md ${
                        isTopOne
                          ? 'border-[#EAB34B]/70 bg-black/80 text-[#EAB34B] shadow-[0_0_16px_rgba(234,179,75,0.3)]'
                          : 'border-white/15 bg-black/75 text-[#FFFFFA]'
                      }`}
                    >
                      {rankLabel}
                    </span>

                    {entry.score !== null ? (
                      <span className="velvet-glass-dark inline-flex h-7 items-center rounded-full border-[#EAB34B]/45 px-2.5 font-mono text-xs font-bold leading-none tabular-nums text-[#EAB34B]">
                        ★ {entry.score}
                      </span>
                    ) : null}
                  </div>

                  {/* Base gradient vignette */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  {/* Hover Review Quote Overlay (when written review exists) */}
                  {hasReview ? (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 translate-y-2 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-3 pb-3 pt-10 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="line-clamp-3 text-xs italic leading-relaxed text-[#FFFFFA]/90">
                        &ldquo;{entry.review}&rdquo;
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="w-full min-w-0 space-y-0.5 px-0.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[entry.media.type]}`}
                    />
                    <p className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-ink transition group-hover:text-accent-bright sm:text-[15px]">
                      {entry.media.title}
                    </p>
                  </div>

                  <p className="truncate font-mono text-[11px] tabular-nums text-ink-muted">
                    {typeLabels[entry.media.type]}
                    {entry.media.releaseYear
                      ? ` · ${entry.media.releaseYear}`
                      : ''}
                  </p>
                </div>
              </button>
            </CinemaStaggerItem>
          );
        })}
      </CinemaStagger>

      <EntryDetailModal
        entry={selectedHighlight}
        readOnly
        onClose={() => setSelectedHighlight(null)}
      />
    </section>
  );
}
