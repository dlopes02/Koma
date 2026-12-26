'use client';

import Image from 'next/image';
import { useState } from 'react';
import { EntryDetailModal } from '@/components/library/entry-detail-modal';
import { useI18n } from '@/components/providers/preferences-provider';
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
            className="h-5 w-1 shrink-0 rounded-full bg-accent"
          />
          <h2 className="truncate font-display text-lg font-extrabold tracking-tight text-ink sm:text-xl">
            {t.publicProfile.highlights.title}
          </h2>
          <span className="hidden shrink-0 rounded-lg border border-line bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-bright sm:inline-flex">
            {t.publicProfile.highlights.eyebrow}
          </span>
        </div>
        <p className="text-xs text-ink-secondary">
          {t.publicProfile.highlights.subtitle}
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-4 lg:grid-cols-[repeat(4,minmax(0,1fr))]">
        {highlights.slice(0, 4).map((entry, index) => {
          const rank = index + 1;

          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedHighlight(entry)}
              aria-label={`${t.publicProfile.highlights.openAriaPrefix} ${entry.media.title}`}
              className="group flex w-full min-w-0 flex-col gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-elevated transition duration-300 group-hover:-translate-y-0.5 group-hover:border-accent-bright/60 group-hover:shadow-lg">
                {entry.media.posterUrl ? (
                  <Image
                    src={entry.media.posterUrl}
                    alt={entry.media.title}
                    fill
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
                    className="object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-elevated to-subtle p-4 text-center font-display text-xs font-semibold text-ink-muted">
                    {t.publicProfile.highlights.noPoster}
                  </div>
                )}

                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex h-6 items-center rounded-lg border px-2 font-mono text-[11px] font-extrabold leading-none backdrop-blur-md ${
                      rank === 1
                        ? 'border-[#EAB34B]/60 bg-black/80 text-[#EAB34B]'
                        : 'border-[#DF5B72]/50 bg-[#912F40]/90 text-[#FFFFFA]'
                    }`}
                  >
                    #{rank}
                  </span>

                  {entry.score !== null ? (
                    <span className="inline-flex h-6 items-center rounded-lg border border-[#EAB34B]/45 bg-black/80 px-2 font-mono text-[11px] font-bold leading-none tabular-nums text-[#EAB34B] backdrop-blur-md">
                      ★ {entry.score}
                    </span>
                  ) : null}
                </div>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
              </div>

              <div className="w-full min-w-0 space-y-1 px-0.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[entry.media.type]}`}
                  />
                  <p className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-ink transition group-hover:text-accent-bright">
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
