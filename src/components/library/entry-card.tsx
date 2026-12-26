'use client';

import Image from 'next/image';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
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

const POSTER_OVERLAY_TYPE_ACCENTS: Record<MediaType, string> = {
  movie: 'border-[#DF5B72]/45 text-[#F69AA9]',
  tv: 'border-[#63B3ED]/45 text-[#9CD3F8]',
  anime: 'border-[#C084FC]/45 text-[#DFB8FE]',
};

const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  watching: 'bg-status-watching',
  completed: 'bg-status-completed',
  planned: 'bg-status-planned',
  dropped: 'bg-status-dropped',
};

const SCORE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

function SelectChevron({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted ${
        compact ? 'right-1.5 sm:right-2' : 'right-2'
      }`}
    >
      <path
        d="M4.5 6.25L8 9.75l3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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

  const progressPercentage =
    maxEpisodes && maxEpisodes > 0
      ? Math.min(100, Math.round((entry.progress / maxEpisodes) * 100))
      : entry.status === 'completed'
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

  const statusOptions: { value: EntryStatus; label: string }[] = [
    { value: 'watching', label: statusLabels.watching },
    { value: 'completed', label: statusLabels.completed },
    { value: 'planned', label: statusLabels.planned },
    { value: 'dropped', label: statusLabels.dropped },
  ];

  const posterAriaLabel = canOpenDetail
    ? readOnly
      ? `${t.library.card.readNoteAriaPrefix} ${media.title}`
      : `${t.library.card.viewDetailsAriaPrefix} ${media.title}`
    : media.title;

  if (variant === 'gallery') {
    return (
      <article className="group flex min-w-0 flex-col gap-2">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-line bg-elevated transition duration-300 group-hover:border-accent-bright/60 group-hover:shadow-lg">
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
                className="object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="bg-koma-grid flex h-full w-full flex-col items-center justify-center gap-2 bg-elevated px-3 text-center">
                <KomaLogo variant="mark" size="sm" className="opacity-55" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                  {t.library.card.noPoster}
                </span>
              </div>
            )}
          </button>

          {/* Top-left score + format pill */}
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex max-w-[calc(100%-3rem)] flex-wrap items-center gap-1">
            {entry.score !== null ? (
              <span className="inline-flex h-6 shrink-0 items-center gap-0.5 rounded-lg border border-[#EAB34B]/45 bg-black/75 px-1.5 font-mono text-[11px] font-bold leading-none tabular-nums text-[#EAB34B] backdrop-blur-md">
                ★ {entry.score}
              </span>
            ) : null}
            <span
              className={`inline-flex h-6 shrink-0 items-center rounded-lg border bg-black/75 px-1.5 text-[10px] font-semibold uppercase leading-none tracking-wide backdrop-blur-md ${POSTER_OVERLAY_TYPE_ACCENTS[media.type]}`}
            >
              {typeLabels[media.type]}
            </span>
          </div>

          {/* Top-right details / review indicator button */}
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1">
            {!readOnly && onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                title={
                  hasReview
                    ? t.library.card.hasReviewTooltip
                    : t.library.card.detailsTooltip
                }
                className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-[#FFFFFA] backdrop-blur-md transition hover:border-[#DF5B72]/70 hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="h-3.5 w-3.5"
                >
                  <circle cx="3.5" cy="8" r="1.25" />
                  <circle cx="8" cy="8" r="1.25" />
                  <circle cx="12.5" cy="8" r="1.25" />
                </svg>
                {hasReview ? (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#DF5B72] ring-2 ring-black/80" />
                ) : null}
              </button>
            ) : hasReview && onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                aria-label={`${t.library.card.readNoteAriaPrefix} ${media.title}`}
                title={t.library.card.hasReviewTooltip}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DF5B72]/45 bg-black/75 text-[#DF5B72] backdrop-blur-md transition hover:bg-black/90"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="h-3.5 w-3.5"
                >
                  <path
                    d="M3 4.5h10M3 8h10M3 11.5h6"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>

          {/* Bottom gradient bar: progress + inline -/+ stepper */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2.5 pt-10">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate font-mono text-[11px] font-semibold leading-none tabular-nums text-[#FFFFFA]">
                {entry.progress}
                {maxEpisodes !== null
                  ? ` / ${maxEpisodes}`
                  : ` ${t.library.card.episodesShort}`}
              </span>

              {!readOnly ? (
                <div className="pointer-events-auto flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={!canDecrement}
                    onClick={() =>
                      onUpdate?.(entry.id, {
                        progress: Math.max(0, entry.progress - 1),
                      })
                    }
                    aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/20 bg-black/70 font-mono text-xs font-bold leading-none text-[#FFFFFA] backdrop-blur-md transition hover:border-white/40 hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    disabled={!canIncrement}
                    onClick={() =>
                      onUpdate?.(entry.id, { progress: entry.progress + 1 })
                    }
                    aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-6 shrink-0 items-center justify-center rounded-md bg-[#912F40] px-2 font-mono text-xs font-bold leading-none text-[#FFFFFA] shadow-xs transition hover:bg-[#A9394C] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    +1
                  </button>
                </div>
              ) : (
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#B4B6C2]">
                  {media.source}
                </span>
              )}
            </div>
          </div>

          {/* Flush bottom progress track */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-white/15">
            <div
              className={`h-full transition-all duration-200 ${
                entry.status === 'completed' ? 'bg-[#34D399]' : 'bg-[#DF5B72]'
              }`}
              style={{ width: `${progressBarWidth}%` }}
            />
          </div>
        </div>

        {/* Minimalist uniform-height metadata block below poster */}
        <div className="flex min-w-0 flex-col gap-1.5 px-0.5">
          <div className="flex h-5 min-w-0 items-center gap-1.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[entry.status]}`}
            />
            {canOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail?.(entry)}
                className="min-w-0 flex-1 truncate text-left font-display text-sm font-semibold leading-tight text-ink transition hover:text-accent-bright focus-visible:outline-none focus-visible:underline"
              >
                {media.title}
              </button>
            ) : (
              <h3 className="min-w-0 flex-1 truncate font-display text-sm font-semibold leading-tight text-ink">
                {media.title}
              </h3>
            )}
          </div>

          {readOnly ? (
            <div className="flex h-7 min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate font-mono text-[11px] tabular-nums text-ink-muted">
                {typeLabels[media.type]}
                {media.releaseYear ? ` · ${media.releaseYear}` : ''}
              </span>

              {hasReview && onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(entry)}
                  className="inline-flex h-6 shrink-0 items-center justify-center rounded-md border border-accent/35 bg-accent-soft px-2 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-bright transition hover:border-accent-bright"
                >
                  {t.library.card.reviewBadge}
                </button>
              ) : (
                <span
                  className={`inline-flex h-6 shrink-0 items-center rounded-md border px-2 text-[10px] font-semibold leading-none whitespace-nowrap ${ENTRY_STATUS_STYLES[entry.status]}`}
                >
                  {statusLabels[entry.status]}
                </span>
              )}
            </div>
          ) : (
            <div className="flex h-7 min-w-0 items-center justify-between gap-1 sm:gap-1.5">
              <div className="relative min-w-0 flex-1">
                <select
                  aria-label={`${t.library.card.statusSelectAriaPrefix} ${media.title}`}
                  value={entry.status}
                  onChange={(event) =>
                    onUpdate?.(entry.id, {
                      status: event.target.value as EntryStatus,
                    })
                  }
                  className="h-7 w-full min-w-0 appearance-none truncate rounded-lg border border-line bg-surface pl-2 pr-5 text-[11px] font-medium text-ink transition hover:border-line-strong focus:border-accent-bright focus:outline-none sm:pl-2.5 sm:pr-6"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <SelectChevron compact />
              </div>

              <div className="relative w-[64px] shrink-0 sm:w-[72px]">
                <select
                  aria-label={`${t.library.card.scoreSelectAriaPrefix} ${media.title}`}
                  value={entry.score === null ? '' : String(entry.score)}
                  onChange={(event) => {
                    const rawValue = event.target.value;
                    onUpdate?.(entry.id, {
                      score: rawValue === '' ? null : Number(rawValue),
                    });
                  }}
                  className="h-7 w-full appearance-none rounded-lg border border-line bg-surface pl-2 pr-5 font-mono text-[11px] font-semibold tabular-nums text-ink transition hover:border-line-strong focus:border-accent-bright focus:outline-none sm:pr-6"
                >
                  <option value="">{t.library.card.scorePlaceholder}</option>
                  {SCORE_OPTIONS.map((scoreValue) => (
                    <option key={scoreValue} value={String(scoreValue)}>
                      ★ {scoreValue}
                    </option>
                  ))}
                </select>
                <SelectChevron compact />
              </div>
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full min-w-0 flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-3 shadow-xs transition duration-150 hover:border-line-strong">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          disabled={!canOpenDetail}
          onClick={() => onOpenDetail?.(entry)}
          aria-label={posterAriaLabel}
          className={`relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-elevated text-left ${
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
              sizes="64px"
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
              <KomaLogo
                variant="mark"
                size="sm"
                className="scale-75 opacity-55"
              />
              <span className="text-[8px]">{t.library.card.noPoster}</span>
            </div>
          )}

          {entry.score !== null ? (
            <span className="absolute bottom-1 right-1 inline-flex items-center rounded border border-[#EAB34B]/45 bg-black/80 px-1 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums text-[#EAB34B] backdrop-blur-md">
              ★{entry.score}
            </span>
          ) : null}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 overflow-hidden">
          <div className="min-w-0 space-y-1">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[entry.status]}`}
                />
                {canOpenDetail ? (
                  <button
                    type="button"
                    onClick={() => onOpenDetail?.(entry)}
                    className="min-w-0 flex-1 truncate text-left font-display text-sm font-bold leading-snug text-ink transition hover:text-accent-bright focus-visible:outline-none focus-visible:underline"
                  >
                    {media.title}
                  </button>
                ) : (
                  <h3 className="min-w-0 flex-1 truncate font-display text-sm font-bold leading-snug text-ink">
                    {media.title}
                  </h3>
                )}
              </div>

              {!readOnly && onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(entry)}
                  aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                  title={t.library.card.detailsTooltip}
                  className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated/80 px-2 text-[11px] font-medium leading-none whitespace-nowrap text-ink-secondary transition hover:border-line-strong hover:text-ink"
                >
                  {t.library.card.details}
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className={`inline-flex h-5 items-center rounded-md border px-1.5 text-[10px] font-semibold leading-none ${MEDIA_TYPE_BADGE_STYLES[media.type]}`}
              >
                {typeLabels[media.type]}
              </span>

              {readOnly ? (
                <span
                  className={`inline-flex h-5 items-center rounded-md border px-1.5 text-[10px] font-semibold leading-none ${ENTRY_STATUS_STYLES[entry.status]}`}
                >
                  {statusLabels[entry.status]}
                </span>
              ) : null}

              {media.releaseYear ? (
                <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                  {media.releaseYear}
                </span>
              ) : null}

              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                · {media.source}
              </span>

              {hasReview ? (
                <span
                  title={t.library.card.hasReviewTooltip}
                  className="inline-flex h-5 items-center gap-1 rounded-md border border-accent/30 bg-accent-soft px-1.5 text-[10px] font-semibold leading-none text-accent-bright"
                >
                  {t.library.card.reviewBadge}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-ink-secondary">
              <span>{t.library.card.progressLabel}</span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {entry.progress}
                {maxEpisodes !== null
                  ? ` / ${maxEpisodes}`
                  : ` ${t.library.card.episodesShort}`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  entry.status === 'completed'
                    ? 'bg-status-completed'
                    : 'bg-accent'
                }`}
                style={{ width: `${progressBarWidth}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {readOnly ? (
        hasReview ? (
          <div className="flex min-w-0 items-center justify-between gap-3 border-t border-line pt-2.5">
            <p className="line-clamp-1 min-w-0 flex-1 text-xs italic text-ink-secondary">
              &ldquo;{entry.review}&rdquo;
            </p>
            {onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent-soft px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-accent-bright transition hover:border-accent-bright"
              >
                {t.library.card.readReview}
              </button>
            ) : null}
          </div>
        ) : null
      ) : (
        <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 border-t border-line pt-2.5 sm:gap-2">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={!canDecrement}
              onClick={() =>
                onUpdate?.(entry.id, {
                  progress: Math.max(0, entry.progress - 1),
                })
              }
              aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated font-mono text-xs font-bold leading-none tabular-nums text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
            >
              −1
            </button>
            <button
              type="button"
              disabled={!canIncrement}
              onClick={() =>
                onUpdate?.(entry.id, { progress: entry.progress + 1 })
              }
              aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-accent px-2.5 font-mono text-xs font-bold leading-none tabular-nums text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-35"
            >
              +1
            </button>
          </div>

          <div className="relative min-w-0">
            <select
              aria-label={`${t.library.card.statusSelectAriaPrefix} ${media.title}`}
              value={entry.status}
              onChange={(event) =>
                onUpdate?.(entry.id, {
                  status: event.target.value as EntryStatus,
                })
              }
              className="h-8 w-full min-w-0 appearance-none truncate rounded-lg border border-line bg-canvas pl-2 pr-6 text-xs font-medium text-ink transition hover:border-line-strong focus:border-accent-bright focus:outline-none sm:pl-2.5 sm:pr-7"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <SelectChevron />
          </div>

          <div className="relative w-[70px] shrink-0 sm:w-[78px]">
            <select
              aria-label={`${t.library.card.scoreSelectAriaPrefix} ${media.title}`}
              value={entry.score === null ? '' : String(entry.score)}
              onChange={(event) => {
                const rawValue = event.target.value;
                onUpdate?.(entry.id, {
                  score: rawValue === '' ? null : Number(rawValue),
                });
              }}
              className="h-8 w-full appearance-none rounded-lg border border-line bg-canvas pl-2 pr-5 font-mono text-xs font-semibold tabular-nums text-ink transition hover:border-line-strong focus:border-accent-bright focus:outline-none sm:pl-2.5 sm:pr-6"
            >
              <option value="">{t.library.card.scorePlaceholder}</option>
              {SCORE_OPTIONS.map((scoreValue) => (
                <option key={scoreValue} value={String(scoreValue)}>
                  ★ {scoreValue}
                </option>
              ))}
            </select>
            <SelectChevron compact />
          </div>
        </div>
      )}
    </article>
  );
}
