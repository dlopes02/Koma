'use client';

import Image from 'next/image';
import { useState } from 'react';
import { MEDIA_TYPE_BADGE_STYLES } from '@/components/library/entry-card';
import { EntryDetailModal } from '@/components/library/entry-detail-modal';
import { useI18n } from '@/components/providers/preferences-provider';
import type { MediaType, UserEntryDTO } from '@/types/media';

interface ProfileHighlightsStripProps {
  highlights: UserEntryDTO[];
}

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
      className="rounded-3xl border border-line-strong bg-surface p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
            {t.publicProfile.highlights.eyebrow}
          </p>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {t.publicProfile.highlights.title}
          </h2>
        </div>
        <p className="text-xs text-ink-secondary">
          {t.publicProfile.highlights.subtitle}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {highlights.slice(0, 4).map((entry, index) => {
          const rank = index + 1;
          const hasReview = Boolean(
            entry.review && entry.review.trim().length > 0,
          );

          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedHighlight(entry)}
              aria-label={`${t.publicProfile.highlights.openAriaPrefix} ${entry.media.title}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-elevated/40 p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-elevated">
                {entry.media.posterUrl ? (
                  <Image
                    src={entry.media.posterUrl}
                    alt={entry.media.title}
                    fill
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
                    className="object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-elevated to-subtle p-4 text-center font-display text-xs font-semibold text-ink-muted">
                    {t.publicProfile.highlights.noPoster}
                  </div>
                )}

                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-[11px] font-extrabold backdrop-blur-md ${
                      rank === 1
                        ? 'border-[#F6B73C]/55 bg-black/80 text-[#F6B73C]'
                        : 'border-white/20 bg-black/75 text-[#F5F0E6]'
                    }`}
                  >
                    #{rank}
                  </span>

                  {entry.score !== null ? (
                    <span className="inline-flex items-center rounded-lg border border-[#F6B73C]/45 bg-black/80 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#F6B73C] backdrop-blur-md">
                      ★ {entry.score}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-1 flex-col justify-between gap-2 px-0.5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${MEDIA_TYPE_BADGE_STYLES[entry.media.type]}`}
                    >
                      {typeLabels[entry.media.type]}
                    </span>
                    {entry.media.releaseYear ? (
                      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                        {entry.media.releaseYear}
                      </span>
                    ) : null}
                  </div>

                  <p className="line-clamp-1 font-display text-sm font-bold text-ink group-hover:text-accent">
                    {entry.media.title}
                  </p>
                </div>

                {hasReview ? (
                  <p className="line-clamp-2 border-t border-line pt-2 text-xs italic leading-relaxed text-ink-secondary">
                    &ldquo;{entry.review?.trim()}&rdquo;
                  </p>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      <EntryDetailModal
        entry={selectedHighlight}
        readOnly
        onClose={() => setSelectedHighlight(null)}
      />
    </section>
  );
}
