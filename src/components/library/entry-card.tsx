'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { SPRING_SNAPPY } from '@/components/shared/motion-primitives';
import type { MediaGridViewMode } from '@/components/shared/virtualized-media-grid';
import type { EntryStatus, MediaType, UserEntryDTO } from '@/types/media';

export interface EntryOptimisticPatch {
  status?: EntryStatus;
  progress?: number;
  score?: number | null;
  review?: string | null;
}

interface EntryCardProps {
  entry: UserEntryDTO;
  variant?: MediaGridViewMode;
  readOnly?: boolean;
  onUpdate?: (entryId: string, patch: EntryOptimisticPatch) => void;
  onOpenDetail?: (entry: UserEntryDTO) => void;
}

export const ENTRY_STATUS_STYLES: Record<EntryStatus, string> = {
  watching:
    'border-status-watching/35 bg-status-watching-soft text-status-watching',
  completed:
    'border-status-completed/35 bg-status-completed-soft text-status-completed',
  planned:
    'border-status-planned/35 bg-status-planned-soft text-status-planned',
  dropped:
    'border-status-dropped/35 bg-status-dropped-soft text-status-dropped',
};

export const MEDIA_TYPE_BADGE_STYLES: Record<MediaType, string> = {
  movie: 'border-format-movie/35 bg-format-movie-soft text-format-movie',
  tv: 'border-format-tv/35 bg-format-tv-soft text-format-tv',
  anime: 'border-format-anime/35 bg-format-anime-soft text-format-anime',
};

const FORMAT_DOT_CLASSES: Record<MediaType, string> = {
  movie: 'bg-format-movie',
  tv: 'bg-format-tv',
  anime: 'bg-format-anime',
};

const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  watching: 'bg-status-watching',
  completed: 'bg-status-completed',
  planned: 'bg-status-planned',
  dropped: 'bg-status-dropped',
};

export function EntryCard({
  entry,
  variant = 'gallery',
  readOnly = false,
  onUpdate,
  onOpenDetail,
}: EntryCardProps) {
  const { t } = useI18n();
  const { media } = entry;
  const maxEpisodes = media.totalEpisodes;
  const canDecrement = entry.progress > 0;
  const canIncrement = maxEpisodes === null || entry.progress < maxEpisodes;
  const hasReview = Boolean(entry.review && entry.review.trim().length > 0);
  const isCompleted = entry.status === 'completed';

  const [justCompleted, setJustCompleted] = useState(false);
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (completionTimerRef.current) {
        clearTimeout(completionTimerRef.current);
      }
    };
  }, []);

  const triggerCompletionPulse = () => {
    setJustCompleted(true);
    if (completionTimerRef.current) {
      clearTimeout(completionTimerRef.current);
    }
    completionTimerRef.current = setTimeout(() => {
      setJustCompleted(false);
    }, 950);
  };

  const handleIncrement = () => {
    if (!canIncrement || !onUpdate) {
      return;
    }
    const nextProgress = entry.progress + 1;
    if (maxEpisodes !== null && nextProgress === maxEpisodes) {
      triggerCompletionPulse();
    }
    onUpdate(entry.id, { progress: nextProgress });
  };

  const handleDecrement = () => {
    if (!canDecrement || !onUpdate) {
      return;
    }
    onUpdate(entry.id, { progress: Math.max(0, entry.progress - 1) });
  };

  const progressPercentage =
    maxEpisodes && maxEpisodes > 0
      ? Math.min(100, Math.round((entry.progress / maxEpisodes) * 100))
      : isCompleted
        ? 100
        : null;

  const progressBarWidth =
    progressPercentage !== null
      ? progressPercentage
      : entry.progress > 0
        ? 38
        : 0;

  const canOpenDetail = Boolean(onOpenDetail) && (!readOnly || hasReview);

  const typeLabels: Record<MediaType, string> = {
    movie: t.common.formats.movie,
    tv: t.common.formats.tv,
    anime: t.common.formats.anime,
  };

  const statusLabels: Record<EntryStatus, string> = {
    watching: t.common.statuses.watching,
    completed: t.common.statuses.completed,
    planned: t.common.statuses.planned,
    dropped: t.common.statuses.dropped,
  };

  const posterAriaLabel = canOpenDetail
    ? readOnly
      ? `${t.library.card.readNoteAriaPrefix} ${media.title}`
      : `${t.library.card.viewDetailsAriaPrefix} ${media.title}`
    : media.title;

  const progressText =
    maxEpisodes !== null
      ? `${entry.progress}/${maxEpisodes}`
      : `${entry.progress} ${t.library.card.episodesShort}`;

  if (variant === 'gallery') {
    return (
      <article className="group flex min-w-0 flex-col gap-2">
        <div
          className={`relative aspect-[2/3] w-full overflow-hidden rounded-2xl border bg-surface transition-all duration-300 group-hover:-translate-y-1 ${
            justCompleted
              ? 'border-[#EAB34B] ring-2 ring-[#EAB34B]/70 shadow-[0_0_28px_-4px_rgba(234,179,75,0.55)]'
              : 'border-line shadow-sm group-hover:border-accent-bright/55 group-hover:shadow-xl dark:border-line/80 dark:shadow-xs dark:group-hover:shadow-[0_18px_36px_-18px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Specular top edge highlight on hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />

          {/* Completion celebratory pulse veil */}
          {justCompleted ? (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0.55 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#34D399]/35 via-[#EAB34B]/20 to-transparent"
            />
          ) : null}

          <button
            type="button"
            disabled={!canOpenDetail}
            onClick={() => onOpenDetail?.(entry)}
            aria-label={posterAriaLabel}
            className={`relative block h-full w-full text-left ${
              canOpenDetail
                ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
                : 'cursor-default'
            }`}
          >
            {media.posterUrl ? (
              <Image
                src={media.posterUrl}
                alt={media.title}
                fill
                sizes="(min-width: 1680px) 16vw, (min-width: 1360px) 19vw, (min-width: 1040px) 23vw, (min-width: 740px) 31vw, 48vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
            ) : (
              <div className="bg-koma-grid flex h-full w-full flex-col items-center justify-center gap-2 bg-elevated px-3 text-center">
                <KomaLogo variant="mark" size="sm" className="opacity-55" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                  {t.library.card.noPoster}
                </span>
              </div>
            )}

            {/* Subtle bottom vignette for legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
            />
          </button>

          {/* Top-left: ultra-clean format badge in dark velvet glass */}
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex items-center">
            <span className="velvet-glass-dark inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2 text-[10px] font-semibold tracking-wide text-[#FFFFFA]/95">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${FORMAT_DOT_CLASSES[media.type]}`}
              />
              <span>{typeLabels[media.type]}</span>
            </span>
          </div>

          {/* Top-right: Champagne Gold score seal + subtle review micro-icon */}
          <div className="pointer-events-none absolute right-2 top-2 z-10 flex items-center gap-1">
            {entry.score !== null ? (
              <span className="velvet-glass-dark inline-flex h-6 shrink-0 items-center gap-0.5 rounded-full border-[#EAB34B]/40 px-2 font-mono text-[11px] font-bold leading-none tabular-nums text-[#EAB34B]">
                ★ {entry.score}
              </span>
            ) : null}

            {hasReview ? (
              readOnly && onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(entry)}
                  aria-label={`${t.library.card.readNoteAriaPrefix} ${media.title}`}
                  title={t.library.card.hasReviewTooltip}
                  className="pointer-events-auto inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-[#DF5B72]/80 bg-[#912F40]/92 px-2 text-[10px] font-semibold leading-none text-[#FFFFFA] shadow-md backdrop-blur-md transition hover:border-[#FFFFFA]/60 hover:bg-[#A9394C]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-3 w-3 shrink-0"
                  >
                    <path
                      d="M3.5 4.75h9M3.5 8h9M3.5 11.25h5.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{t.library.card.reviewBadge}</span>
                </button>
              ) : (
                <span
                  title={t.library.card.hasReviewTooltip}
                  className="velvet-glass-dark inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-white/25 text-[#FFFFFA]"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-3 w-3"
                  >
                    <path
                      d="M3.5 4.75h9M3.5 8h9M3.5 11.25h5.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              )
            ) : null}
          </div>

          {/* Editable Quick Controls */}
          {!readOnly ? (
            <>
              {/* Desktop: slides up smoothly on hover / focus-within */}
              <div className="pointer-events-none absolute inset-x-2 bottom-2.5 z-20 hidden translate-y-2 opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 md:block">
                <div className="velvet-glass-dark pointer-events-auto flex h-9 items-center justify-between gap-1 rounded-xl border-white/25 px-1.5">
                  <button
                    type="button"
                    disabled={!canDecrement}
                    onClick={handleDecrement}
                    aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/15 text-xs font-bold text-[#FFFFFA] transition hover:border-white/35 hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    −
                  </button>

                  <motion.span
                    key={entry.progress}
                    initial={{ y: -3, opacity: 0.65 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={SPRING_SNAPPY}
                    className="min-w-0 truncate px-1 font-mono text-[11px] font-semibold tabular-nums text-[#FFFFFA]"
                  >
                    {progressText}
                  </motion.span>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={!canIncrement}
                      onClick={handleIncrement}
                      aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
                      className="inline-flex h-6 shrink-0 items-center justify-center rounded-lg border border-[#DF5B72]/50 bg-[#912F40] px-2 font-mono text-[11px] font-bold leading-none text-[#FFFFFA] shadow-xs transition hover:bg-[#A9394C] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      +1
                    </button>

                    {onOpenDetail ? (
                      <button
                        type="button"
                        onClick={() => onOpenDetail(entry)}
                        aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                        title={t.library.card.detailsTooltip}
                        className="inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-lg border border-white/20 bg-white/15 px-1.5 text-[10px] font-semibold leading-none text-[#FFFFFA] transition hover:border-white/35 hover:bg-white/25"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3 w-3 shrink-0"
                        >
                          <path
                            d="M11.3 2.7a1.5 1.5 0 0 1 2.12 2.12L6.2 12.05l-3.1.85.85-3.1L11.3 2.7Z"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span className="hidden xl:inline">
                          {t.library.card.edit}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Mobile / Touch (< md): tactile +1 button + clear edit button */}
              <div className="absolute bottom-2.5 right-2 z-20 flex items-center gap-1.5 md:hidden">
                {canIncrement && !isCompleted ? (
                  <button
                    type="button"
                    onClick={handleIncrement}
                    aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-[#912F40]/95 px-2.5 font-mono text-[11px] font-bold leading-none text-[#FFFFFA] shadow-md backdrop-blur-md active:scale-95"
                  >
                    +1
                  </button>
                ) : (
                  <span className="velvet-glass-dark pointer-events-none inline-flex h-7 items-center rounded-lg border-white/25 px-2 font-mono text-[10px] font-semibold tabular-nums text-[#FFFFFA]">
                    {progressText}
                  </span>
                )}

                {onOpenDetail ? (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(entry)}
                    aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                    title={t.library.card.detailsTooltip}
                    className="velvet-glass-dark inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-white/25 text-[#FFFFFA] shadow-md active:scale-95"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        d="M11.3 2.7a1.5 1.5 0 0 1 2.12 2.12L6.2 12.05l-3.1.85.85-3.1L11.3 2.7Z"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ) : null}
              </div>
            </>
          ) : null}

          {/* Continuous flush bottom progress track */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-white/15">
            <div
              className={`h-full transition-all duration-500 ease-out ${
                isCompleted
                  ? 'bg-gradient-to-r from-[#912F40] via-[#DF5B72] to-[#EAB34B]'
                  : 'bg-gradient-to-r from-[#912F40] to-[#DF5B72]'
              }`}
              style={{ width: `${progressBarWidth}%` }}
            />
          </div>
        </div>

        {/* Clean 2-line minimalist editorial footer (zero form controls) */}
        <div className="flex min-w-0 flex-col gap-0.5 px-0.5">
          {canOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail?.(entry)}
              title={media.title}
              className="line-clamp-1 min-w-0 text-left font-display text-sm font-semibold leading-snug text-ink transition hover:text-accent-bright focus-visible:outline-none focus-visible:underline"
            >
              {media.title}
            </button>
          ) : (
            <h3
              title={media.title}
              className="line-clamp-1 min-w-0 font-display text-sm font-semibold leading-snug text-ink"
            >
              {media.title}
            </h3>
          )}

          <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASSES[entry.status]}`}
            />
            <span className="min-w-0 truncate">
              {statusLabels[entry.status]}
              {media.releaseYear ? ` · ${media.releaseYear}` : ''}
              {maxEpisodes !== null || entry.progress > 0
                ? ` · ${progressText}`
                : ''}
            </span>
          </div>
        </div>
      </article>
    );
  }

  // Editorial Strip (Compact Mode)
  return (
    <article
      className={`velvet-surface group flex h-full min-w-0 items-center gap-3 rounded-2xl p-2.5 transition-all duration-200 sm:gap-3.5 sm:p-3 ${
        justCompleted
          ? 'border-[#EAB34B] ring-2 ring-[#EAB34B]/55'
          : 'hover:border-line-strong'
      }`}
    >
      {/* Crisp compact poster */}
      <button
        type="button"
        disabled={!canOpenDetail}
        onClick={() => onOpenDetail?.(entry)}
        aria-label={posterAriaLabel}
        className={`relative aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-elevated text-left sm:w-12 ${
          canOpenDetail
            ? 'cursor-pointer transition group-hover:border-accent-bright/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
            : 'cursor-default'
        }`}
      >
        {media.posterUrl ? (
          <Image
            src={media.posterUrl}
            alt={media.title}
            fill
            sizes="48px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-1 text-center">
            <KomaLogo
              variant="mark"
              size="sm"
              className="scale-75 opacity-55"
            />
          </div>
        )}
      </button>

      {/* Center info + thin progress bar */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 overflow-hidden">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASSES[entry.status]}`}
          />
          {canOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail?.(entry)}
              title={media.title}
              className="min-w-0 flex-1 truncate text-left font-display text-sm font-semibold leading-tight text-ink transition hover:text-accent-bright focus-visible:outline-none focus-visible:underline"
            >
              {media.title}
            </button>
          ) : (
            <h3
              title={media.title}
              className="min-w-0 flex-1 truncate font-display text-sm font-semibold leading-tight text-ink"
            >
              {media.title}
            </h3>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-ink-secondary">
            <span
              className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT_CLASSES[media.type]}`}
            />
            {typeLabels[media.type]}
          </span>
          <span className="truncate">{statusLabels[entry.status]}</span>
          {media.releaseYear ? (
            <span className="shrink-0 font-mono tabular-nums">
              · {media.releaseYear}
            </span>
          ) : null}
          {entry.score !== null ? (
            <span className="inline-flex shrink-0 items-center rounded border border-gold/30 bg-gold-soft px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums text-gold sm:hidden">
              ★ {entry.score}
            </span>
          ) : null}
          {hasReview ? (
            <span
              title={t.library.card.hasReviewTooltip}
              className="inline-flex shrink-0 items-center rounded border border-accent/30 bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold leading-none text-accent-bright"
            >
              {t.library.card.reviewBadge}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-subtle">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isCompleted
                  ? 'bg-gradient-to-r from-[#912F40] via-[#DF5B72] to-[#EAB34B]'
                  : 'bg-gradient-to-r from-[#912F40] to-[#DF5B72]'
              }`}
              style={{ width: `${progressBarWidth}%` }}
            />
          </div>
          <motion.span
            key={entry.progress}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-ink-secondary"
          >
            {progressText}
          </motion.span>
        </div>
      </div>

      {/* Right actions block (well-aligned, never cramped at 360px) */}
      <div className="flex shrink-0 items-center gap-1.5">
        {entry.score !== null ? (
          <span className="hidden h-8 shrink-0 items-center rounded-xl border border-gold/30 bg-gold-soft px-2.5 font-mono text-xs font-bold leading-none tabular-nums text-gold sm:inline-flex">
            ★ {entry.score}
          </span>
        ) : null}

        {!readOnly ? (
          <>
            <button
              type="button"
              disabled={!canDecrement}
              onClick={handleDecrement}
              aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-elevated font-mono text-xs font-bold leading-none text-ink transition hover:border-accent-bright/60 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-35"
            >
              −
            </button>
            <button
              type="button"
              disabled={!canIncrement}
              onClick={handleIncrement}
              aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-xl bg-accent px-2.5 font-mono text-xs font-bold leading-none text-accent-ink shadow-xs transition hover:bg-accent-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
            >
              +1
            </button>
            {onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                title={t.library.card.detailsTooltip}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-elevated text-xs font-semibold text-ink transition hover:border-accent-bright/60 hover:bg-surface sm:w-auto sm:px-2.5"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="h-3.5 w-3.5 shrink-0"
                >
                  <path
                    d="M11.3 2.7a1.5 1.5 0 0 1 2.12 2.12L6.2 12.05l-3.1.85.85-3.1L11.3 2.7Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="hidden sm:inline">{t.library.card.edit}</span>
              </button>
            ) : null}
          </>
        ) : hasReview && onOpenDetail ? (
          <button
            type="button"
            onClick={() => onOpenDetail(entry)}
            aria-label={`${t.library.card.readNoteAriaPrefix} ${media.title}`}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-xl border border-accent-bright/55 bg-accent-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-bright transition hover:border-accent-bright hover:bg-accent hover:text-accent-ink"
          >
            {t.library.card.readReview}
          </button>
        ) : null}
      </div>
    </article>
  );
}
