'use client';

import Image from 'next/image';
import { useI18n } from '@/components/providers/preferences-provider';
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
  movie: 'border-[#FF5A45]/45 text-[#FF8A7A]',
  tv: 'border-[#22D3EE]/45 text-[#67E8F9]',
  anime: 'border-[#D946EF]/45 text-[#F0ABFC]',
};

const SCORE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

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
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lg">
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-elevated">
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
                className="object-cover transition duration-500 group-hover:scale-[1.035]"
              />
            ) : (
              <div className="bg-koma-grid flex h-full w-full flex-col items-center justify-center gap-1.5 bg-elevated px-3 text-center">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 font-display text-sm font-extrabold text-accent">
                  K
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                  {t.library.card.noPoster}
                </span>
              </div>
            )}

            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5">
              <span
                className={`inline-flex items-center rounded-lg border bg-black/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md ${POSTER_OVERLAY_TYPE_ACCENTS[media.type]}`}
              >
                {typeLabels[media.type]}
              </span>

              <div className="flex items-center gap-1">
                {hasReview ? (
                  <span
                    title={t.library.card.hasReviewTooltip}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-[#F5F0E6] backdrop-blur-md"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-3 w-3 text-[#FF5A45]"
                    >
                      <path
                        d="M3 4.5h10M3 8h10M3 11.5h6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                ) : null}

                {entry.score !== null ? (
                  <span className="inline-flex items-center gap-0.5 rounded-lg border border-[#F6B73C]/45 bg-black/80 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#F6B73C] backdrop-blur-md">
                    ★ {entry.score}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-2.5 pb-2 pt-8">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-medium tabular-nums text-[#F5F0E6]/90">
                <span>
                  {media.releaseYear ?? '—'} · {media.source.toUpperCase()}
                </span>
                <span>
                  {entry.progress}
                  {maxEpisodes !== null
                    ? `/${maxEpisodes}`
                    : ` ${t.library.card.episodesShort}`}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    entry.status === 'completed'
                      ? 'bg-[#34D399]'
                      : 'bg-[#FF4632]'
                  }`}
                  style={{ width: `${progressBarWidth}%` }}
                />
              </div>
            </div>
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
          <div className="space-y-1">
            {canOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail?.(entry)}
                className="line-clamp-1 w-full text-left font-display text-sm font-bold leading-snug text-ink transition hover:text-accent focus-visible:outline-none focus-visible:underline"
              >
                {media.title}
              </button>
            ) : (
              <h3 className="line-clamp-1 font-display text-sm font-bold leading-snug text-ink">
                {media.title}
              </h3>
            )}

            {readOnly ? (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${ENTRY_STATUS_STYLES[entry.status]}`}
                >
                  {statusLabels[entry.status]}
                </span>
                {hasReview && onOpenDetail ? (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(entry)}
                    className="text-[11px] font-semibold text-accent transition hover:text-accent-hover"
                  >
                    {t.library.card.readReview}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {readOnly ? (
            hasReview ? (
              <p className="line-clamp-2 border-t border-line pt-2 text-[11px] italic leading-relaxed text-ink-secondary">
                &ldquo;{entry.review}&rdquo;
              </p>
            ) : null
          ) : (
            <div className="space-y-2 border-t border-line pt-2.5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!canDecrement}
                    onClick={() =>
                      onUpdate?.(entry.id, {
                        progress: Math.max(0, entry.progress - 1),
                      })
                    }
                    aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-elevated font-mono text-[11px] font-bold tabular-nums text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    disabled={!canIncrement}
                    onClick={() =>
                      onUpdate?.(entry.id, { progress: entry.progress + 1 })
                    }
                    aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
                    className="inline-flex h-7 items-center justify-center rounded-lg bg-accent px-2.5 font-mono text-[11px] font-bold tabular-nums text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    +1
                  </button>
                </div>

                {onOpenDetail ? (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(entry)}
                    aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                    title={t.library.card.detailsTooltip}
                    className="rounded-lg border border-line bg-elevated/80 px-2 py-1 text-[11px] font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
                  >
                    {t.library.card.details}
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-1.5">
                <select
                  aria-label={`${t.library.card.statusSelectAriaPrefix} ${media.title}`}
                  value={entry.status}
                  onChange={(event) =>
                    onUpdate?.(entry.id, {
                      status: event.target.value as EntryStatus,
                    })
                  }
                  className="h-7 min-w-0 rounded-lg border border-line bg-canvas px-2 text-[11px] font-medium text-ink transition focus:border-accent focus:outline-none"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={`${t.library.card.scoreSelectAriaPrefix} ${media.title}`}
                  value={entry.score === null ? '' : String(entry.score)}
                  onChange={(event) => {
                    const rawValue = event.target.value;
                    onUpdate?.(entry.id, {
                      score: rawValue === '' ? null : Number(rawValue),
                    });
                  }}
                  className="h-7 rounded-lg border border-line bg-canvas px-1.5 font-mono text-[11px] tabular-nums text-ink transition focus:border-accent focus:outline-none"
                >
                  <option value="">{t.library.card.scorePlaceholder}</option>
                  {SCORE_OPTIONS.map((scoreValue) => (
                    <option key={scoreValue} value={String(scoreValue)}>
                      ★ {scoreValue}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col justify-between gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-xs transition duration-150 hover:border-line-strong">
      <div className="flex gap-3.5">
        <button
          type="button"
          disabled={!canOpenDetail}
          onClick={() => onOpenDetail?.(entry)}
          aria-label={posterAriaLabel}
          className={`relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-elevated text-left ${
            canOpenDetail
              ? 'cursor-pointer transition group-hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
              : 'cursor-default'
          }`}
        >
          {media.posterUrl ? (
            <Image
              src={media.posterUrl}
              alt={media.title}
              fill
              sizes="80px"
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              <span className="text-accent">Koma</span>
              <span className="text-[9px]">{t.library.card.noPoster}</span>
            </div>
          )}

          {entry.score !== null ? (
            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md border border-[#F6B73C]/45 bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#F6B73C] backdrop-blur-md">
              ★ {entry.score}
            </span>
          ) : null}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              {canOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail?.(entry)}
                  className="line-clamp-2 text-left font-display text-sm font-bold leading-snug text-ink transition hover:text-accent focus-visible:outline-none focus-visible:underline"
                >
                  {media.title}
                </button>
              ) : (
                <h3 className="line-clamp-2 font-display text-sm font-bold leading-snug text-ink">
                  {media.title}
                </h3>
              )}

              {!readOnly && onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(entry)}
                  aria-label={`${t.library.card.openDetailsAriaPrefix} ${media.title}`}
                  title={t.library.card.detailsTooltip}
                  className="shrink-0 rounded-lg border border-line bg-elevated/80 px-2 py-1 text-[11px] font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
                >
                  {t.library.card.details}
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${MEDIA_TYPE_BADGE_STYLES[media.type]}`}
              >
                {typeLabels[media.type]}
              </span>

              {readOnly ? (
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${ENTRY_STATUS_STYLES[entry.status]}`}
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
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-elevated px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-2.5 w-2.5 text-accent"
                  >
                    <path
                      d="M3 4.5h10M3 8h10M3 11.5h6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  {t.library.card.reviewBadge}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>{t.library.card.progressLabel}</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-ink">
                {entry.progress}
                {maxEpisodes !== null
                  ? ` / ${maxEpisodes}`
                  : ` ${t.library.card.episodesShort}`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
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
          <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5">
            <p className="line-clamp-1 flex-1 text-xs italic text-ink-secondary">
              &ldquo;{entry.review}&rdquo;
            </p>
            {onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                className="shrink-0 text-xs font-semibold text-accent transition hover:text-accent-hover"
              >
                {t.library.card.readReview}
              </button>
            ) : null}
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-t border-line pt-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canDecrement}
              onClick={() =>
                onUpdate?.(entry.id, {
                  progress: Math.max(0, entry.progress - 1),
                })
              }
              aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-elevated font-mono text-xs font-bold tabular-nums text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
            >
              -1
            </button>
            <button
              type="button"
              disabled={!canIncrement}
              onClick={() =>
                onUpdate?.(entry.id, { progress: entry.progress + 1 })
              }
              aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
              className="inline-flex h-8 items-center justify-center rounded-lg bg-accent px-2.5 font-mono text-xs font-bold tabular-nums text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-35"
            >
              +1
            </button>
          </div>

          <select
            aria-label={`${t.library.card.statusSelectAriaPrefix} ${media.title}`}
            value={entry.status}
            onChange={(event) =>
              onUpdate?.(entry.id, {
                status: event.target.value as EntryStatus,
              })
            }
            className="h-8 min-w-0 rounded-lg border border-line bg-canvas px-2 text-xs font-medium text-ink transition focus:border-accent focus:outline-none"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label={`${t.library.card.scoreSelectAriaPrefix} ${media.title}`}
            value={entry.score === null ? '' : String(entry.score)}
            onChange={(event) => {
              const rawValue = event.target.value;
              onUpdate?.(entry.id, {
                score: rawValue === '' ? null : Number(rawValue),
              });
            }}
            className="h-8 rounded-lg border border-line bg-canvas px-2 font-mono text-xs tabular-nums text-ink transition focus:border-accent focus:outline-none"
          >
            <option value="">{t.library.card.scorePlaceholder}</option>
            {SCORE_OPTIONS.map((scoreValue) => (
              <option key={scoreValue} value={String(scoreValue)}>
                ★ {scoreValue}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  );
}
