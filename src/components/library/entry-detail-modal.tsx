'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import { KomaLogo } from '@/components/shared/koma-logo';
import { SPRING_MODAL } from '@/components/shared/motion-primitives';
import {
  resolveSeasonPosition,
  toCumulativeProgress,
} from '@/lib/media/tv-seasons';
import type {
  EntryStatus,
  MediaType,
  TvSeasonDTO,
  TvSeasonsResponse,
  UserEntryDTO,
} from '@/types/media';
import {
  ENTRY_STATUS_STYLES,
  MEDIA_TYPE_BADGE_STYLES,
  type EntryOptimisticPatch,
} from './entry-card';

interface EntryDetailModalProps {
  entry: UserEntryDTO | null;
  readOnly?: boolean;
  onClose: () => void;
  onSave?: (entryId: string, patch: EntryOptimisticPatch) => void;
  onDelete?: (entryId: string) => void;
}

const SCORE_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const MAX_REVIEW_LENGTH = 2000;
const tvSeasonsClientCache = new Map<string, TvSeasonDTO[]>();

function isGenericSeasonName(name: string, seasonNumber: number): boolean {
  const normalized = name.trim().toLowerCase();
  return (
    normalized === `season ${seasonNumber}` ||
    normalized === `temporada ${seasonNumber}` ||
    normalized === `series ${seasonNumber}` ||
    normalized === `s${seasonNumber}` ||
    normalized === `t${seasonNumber}`
  );
}

const STATUS_DOT_CLASSES: Record<EntryStatus, string> = {
  watching: 'bg-status-watching',
  completed: 'bg-status-completed',
  planned: 'bg-status-planned',
  dropped: 'bg-status-dropped',
};

interface EntryDetailModalContentProps {
  entry: UserEntryDTO;
  readOnly: boolean;
  onClose: () => void;
  onSave?: (entryId: string, patch: EntryOptimisticPatch) => void;
  onDelete?: (entryId: string) => void;
}

function EntryDetailModalContent({
  entry,
  readOnly,
  onClose,
  onSave,
  onDelete,
}: EntryDetailModalContentProps) {
  const { t, intlLocale } = useI18n();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [status, setStatus] = useState<EntryStatus>(entry.status);
  const [progress, setProgress] = useState<number>(entry.progress);
  const [score, setScore] = useState<number | null>(entry.score);
  const [review, setReview] = useState<string>(entry.review ?? '');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { media } = entry;
  const maxEpisodes = media.totalEpisodes;
  const isTmdbTv = media.source === 'tmdb' && media.type === 'tv';
  const cachedSeasons = isTmdbTv
    ? tvSeasonsClientCache.get(media.externalId)
    : undefined;
  const [seasons, setSeasons] = useState<TvSeasonDTO[]>(cachedSeasons ?? []);
  const [isLoadingSeasons, setIsLoadingSeasons] = useState<boolean>(
    isTmdbTv && cachedSeasons === undefined,
  );
  const [selectedSeasonOverride, setSelectedSeasonOverride] = useState<
    number | null
  >(null);
  const [isSeasonsListExpanded, setIsSeasonsListExpanded] = useState(true);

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

  const statusChoices: { value: EntryStatus; label: string }[] = [
    { value: 'watching', label: statusLabels.watching },
    { value: 'completed', label: statusLabels.completed },
    { value: 'planned', label: statusLabels.planned },
    { value: 'dropped', label: statusLabels.dropped },
  ];

  const effectiveProgress = readOnly ? entry.progress : progress;
  const effectiveStatus = readOnly ? entry.status : status;
  const progressBarPercent =
    maxEpisodes && maxEpisodes > 0
      ? Math.min(100, Math.round((effectiveProgress / maxEpisodes) * 100))
      : effectiveStatus === 'completed'
        ? 100
        : effectiveProgress > 0
          ? 38
          : 0;

  const seasonPosition = useMemo(
    () => resolveSeasonPosition(effectiveProgress, seasons),
    [effectiveProgress, seasons],
  );

  const displayedSeasonItem = useMemo(() => {
    if (!seasonPosition) {
      return null;
    }
    if (selectedSeasonOverride !== null) {
      const overridden = seasonPosition.seasonProgressList.find(
        (item) => item.seasonNumber === selectedSeasonOverride,
      );
      if (overridden) {
        return overridden;
      }
    }
    return (
      seasonPosition.seasonProgressList.find(
        (item) => item.seasonNumber === seasonPosition.seasonNumber,
      ) ??
      seasonPosition.seasonProgressList[0] ??
      null
    );
  }, [seasonPosition, selectedSeasonOverride]);

  const totalMappedEpisodes = useMemo(() => {
    if (!seasonPosition || seasonPosition.seasonProgressList.length === 0) {
      return maxEpisodes;
    }
    return seasonPosition.seasonProgressList[
      seasonPosition.seasonProgressList.length - 1
    ].endCumulative;
  }, [maxEpisodes, seasonPosition]);

  const lastCompletedSeasonNumber = useMemo(() => {
    if (!seasonPosition) {
      return null;
    }
    for (
      let index = seasonPosition.seasonProgressList.length - 1;
      index >= 0;
      index -= 1
    ) {
      const item = seasonPosition.seasonProgressList[index];
      if (item.isCompleted) {
        return item.seasonNumber;
      }
    }
    return null;
  }, [seasonPosition]);

  useEffect(() => {
    if (!isTmdbTv || tvSeasonsClientCache.has(media.externalId)) {
      return;
    }

    const controller = new AbortController();

    async function loadSeasons() {
      try {
        const response = await fetch(
          `/api/media/tv-seasons/${encodeURIComponent(media.externalId)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          return;
        }
        const payload = (await response.json()) as Partial<TvSeasonsResponse>;
        const fetchedSeasons = Array.isArray(payload.seasons)
          ? payload.seasons
          : [];

        if (!controller.signal.aborted) {
          if (fetchedSeasons.length > 0) {
            tvSeasonsClientCache.set(media.externalId, fetchedSeasons);
          }
          setSeasons(fetchedSeasons);
        }
      } catch {
        // Silent fallback: keep standard episode counter UI
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingSeasons(false);
        }
      }
    }

    void loadSeasons();

    return () => {
      controller.abort();
    };
  }, [isTmdbTv, media.externalId]);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  function handleStatusSelect(nextStatus: EntryStatus) {
    setStatus(nextStatus);
    if (
      nextStatus === 'completed' &&
      progress === 0 &&
      maxEpisodes !== null &&
      maxEpisodes > 0
    ) {
      setProgress(maxEpisodes);
    }
    setValidationError(null);
  }

  function handleProgressValue(
    nextValue: number,
    options?: { keepSeasonOverride?: boolean },
  ) {
    const clampedMin = Math.max(0, Math.trunc(nextValue));
    const clamped =
      maxEpisodes !== null ? Math.min(maxEpisodes, clampedMin) : clampedMin;
    if (!options?.keepSeasonOverride) {
      setSelectedSeasonOverride(null);
    }
    setProgress(clamped);
    if (
      maxEpisodes !== null &&
      clamped === maxEpisodes &&
      status !== 'completed'
    ) {
      setStatus('completed');
    }
    setValidationError(null);
  }

  function handleSeasonSelect(nextSeasonNumber: number) {
    if (!seasonPosition) {
      return;
    }
    const targetSeason = seasonPosition.seasonProgressList.find(
      (item) => item.seasonNumber === nextSeasonNumber,
    );
    if (!targetSeason) {
      return;
    }

    const nextEpisodeInSeason =
      targetSeason.watchedInSeason > 0 ? targetSeason.watchedInSeason : 0;

    setSelectedSeasonOverride(nextSeasonNumber);
    handleProgressValue(
      toCumulativeProgress(
        nextSeasonNumber,
        nextEpisodeInSeason,
        seasons,
        maxEpisodes,
      ),
      { keepSeasonOverride: true },
    );
  }

  function handleEpisodeInSeasonSelect(nextEpisodeInSeason: number) {
    if (!displayedSeasonItem) {
      return;
    }

    const nextCumulative = toCumulativeProgress(
      displayedSeasonItem.seasonNumber,
      nextEpisodeInSeason,
      seasons,
      maxEpisodes,
    );

    if (nextEpisodeInSeason === 0) {
      setSelectedSeasonOverride(displayedSeasonItem.seasonNumber);
      handleProgressValue(nextCumulative, { keepSeasonOverride: true });
      return;
    }

    handleProgressValue(nextCumulative);
  }

  function handleSaveChanges() {
    if (!onSave) {
      return;
    }

    if (maxEpisodes !== null && progress > maxEpisodes) {
      setValidationError(
        `${t.detailModal.maxProgressErrorPrefix} ${maxEpisodes} ${t.detailModal.maxProgressErrorSuffix}`,
      );
      return;
    }

    const trimmedReview = review.trim();
    if (trimmedReview.length > MAX_REVIEW_LENGTH) {
      setValidationError(
        `${t.detailModal.maxReviewErrorPrefix} ${MAX_REVIEW_LENGTH} ${t.detailModal.maxReviewErrorSuffix}`,
      );
      return;
    }

    const normalizedReview = trimmedReview.length === 0 ? null : trimmedReview;
    const patch: EntryOptimisticPatch = {};

    if (status !== entry.status) {
      patch.status = status;
    }
    if (progress !== entry.progress) {
      patch.progress = progress;
    }
    if (score !== entry.score) {
      patch.score = score;
    }
    if (normalizedReview !== (entry.review ?? null)) {
      patch.review = normalizedReview;
    }

    if (Object.keys(patch).length > 0) {
      onSave(entry.id, patch);
    }
    onClose();
  }

  function handleConfirmDelete() {
    if (!onDelete) {
      return;
    }
    onDelete(entry.id);
    onClose();
  }

  const formattedUpdated = new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(entry.updatedAt));

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-detail-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-md sm:items-center sm:p-4 dark:bg-black/75"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={SPRING_MODAL}
        className="velvet-surface relative flex max-h-[92dvh] w-full min-w-0 max-w-3xl flex-col overflow-hidden rounded-t-3xl border-line-strong text-ink shadow-2xl sm:rounded-3xl"
      >
        {/* Ambient Poster Blur Backdrop */}
        {media.posterUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden"
          >
            <Image
              src={media.posterUrl}
              alt=""
              fill
              sizes="768px"
              className="scale-125 object-cover opacity-25 blur-3xl dark:opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-surface/35 via-surface/80 to-surface" />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="bg-koma-glow pointer-events-none absolute inset-x-0 top-0 h-44 opacity-70"
          />
        )}

        {/* Top Bar with Close Button */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex h-5 items-center rounded-md border px-2 text-[10px] font-semibold leading-none ${MEDIA_TYPE_BADGE_STYLES[media.type]}`}
            >
              {typeLabels[media.type]}
            </span>
            {media.releaseYear ? (
              <span className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                {media.releaseYear}
              </span>
            ) : null}
            <span className="inline-flex h-5 items-center rounded border border-line bg-surface/85 px-1.5 font-mono text-[10px] font-semibold uppercase leading-none tracking-wider text-ink-secondary">
              {media.source}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t.detailModal.closeAria}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface/95 p-0 text-xs font-semibold leading-none text-ink shadow-xs backdrop-blur-md transition hover:border-accent-bright/60 hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto sm:px-3"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="h-4 w-4 sm:hidden"
            >
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="hidden font-mono sm:inline">
              {t.common.escapeKey}
            </span>
          </button>
        </div>

        {/* Scrollable Cinematic Split Body */}
        <div className="relative z-10 min-w-0 flex-1 overflow-y-auto px-4 pb-5 pt-3 sm:px-6 sm:pb-6 sm:pt-4">
          <div className="grid min-w-0 gap-5 md:grid-cols-[220px_minmax(0,1fr)] md:gap-6">
            {/* Left Column: Crisp 2:3 Poster + Visual Status + Progress Controls */}
            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex items-start gap-4 md:flex-col">
                <div className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-2xl border border-line-strong bg-elevated shadow-xl md:w-full">
                  {media.posterUrl ? (
                    <Image
                      src={media.posterUrl}
                      alt={media.title}
                      fill
                      sizes="(min-width: 768px) 220px, 96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="bg-koma-grid flex h-full w-full flex-col items-center justify-center gap-2 px-2 text-center">
                      <KomaLogo
                        variant="mark"
                        size="sm"
                        className="opacity-60"
                      />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        {t.library.card.noPoster}
                      </span>
                    </div>
                  )}

                  {/* Status Pill Over Poster Bottom-Left */}
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1.5">
                    <span className="velvet-glass-dark inline-flex h-6 max-w-full items-center gap-1.5 truncate rounded-full px-2.5 text-[10px] font-semibold text-[#FFFFFA]">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT_CLASSES[effectiveStatus]}`}
                      />
                      <span className="truncate">
                        {statusLabels[effectiveStatus]}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Mobile-only Title next to poster */}
                <div className="min-w-0 flex-1 space-y-1.5 pt-1 md:hidden">
                  <h2 className="break-words font-display text-lg font-extrabold leading-snug tracking-tight text-ink">
                    {media.title}
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    {maxEpisodes !== null
                      ? `${maxEpisodes} ${
                          maxEpisodes === 1
                            ? t.detailModal.unitSingular
                            : t.detailModal.episodesPlural
                        }`
                      : t.detailModal.openEndedEpisodes}
                  </p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {t.detailModal.updatedOn} {formattedUpdated}
                  </p>
                </div>
              </div>

              {/* Progress Card in Left Column */}
              <div className="space-y-3 rounded-2xl border border-line bg-elevated/55 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-ink-secondary">
                    {t.library.card.progressLabel}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-ink">
                    {effectiveProgress}
                    {maxEpisodes !== null
                      ? ` / ${maxEpisodes}`
                      : ` ${t.library.card.episodesShort}`}
                  </span>
                </div>

                {isLoadingSeasons ? (
                  <div
                    aria-hidden="true"
                    className="velvet-shimmer h-5 w-24 rounded-full"
                  />
                ) : seasonPosition ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex h-5 items-center rounded-full border border-accent/35 bg-accent-soft px-2 font-mono text-[10px] font-bold leading-none tabular-nums text-accent-bright">
                      {t.detailModal.seasons.shortPrefix}
                      {seasonPosition.seasonNumber} ·{' '}
                      {t.detailModal.seasons.episodeShort}{' '}
                      {seasonPosition.episodeInSeason}
                    </span>
                    {seasonPosition.isCompletedAll ? (
                      <span className="inline-flex h-5 items-center rounded-full border border-status-completed/40 bg-status-completed-soft px-2 text-[10px] font-semibold leading-none text-status-completed">
                        {t.detailModal.seasons.completedBadge}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      effectiveStatus === 'completed'
                        ? 'bg-gradient-to-r from-[#912F40] via-[#DF5B72] to-[#EAB34B]'
                        : 'bg-gradient-to-r from-[#912F40] to-[#DF5B72]'
                    }`}
                    style={{ width: `${progressBarPercent}%` }}
                  />
                </div>

                {!readOnly ? (
                  <div className="space-y-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={progress <= 0}
                        onClick={() => handleProgressValue(progress - 1)}
                        aria-label={`${t.library.card.decrementAriaPrefix} ${media.title}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface font-mono text-xs font-bold leading-none text-ink transition hover:border-accent-bright/60 hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>
                      <input
                        id="detail-progress-input"
                        aria-label={t.detailModal.progressLabel}
                        type="number"
                        min={0}
                        max={maxEpisodes ?? undefined}
                        value={progress}
                        onChange={(event) => {
                          const parsed = Number(event.target.value);
                          if (!Number.isNaN(parsed)) {
                            handleProgressValue(parsed);
                          }
                        }}
                        className="h-9 min-w-0 flex-1 rounded-xl border border-line-strong bg-canvas px-2 text-center font-mono text-sm font-bold tabular-nums text-ink focus:border-accent-bright focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={
                          maxEpisodes !== null && progress >= maxEpisodes
                        }
                        onClick={() => handleProgressValue(progress + 1)}
                        aria-label={`${t.library.card.incrementAriaPrefix} ${media.title}`}
                        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-accent px-3 font-mono text-xs font-bold leading-none text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +1
                      </button>
                    </div>

                    {maxEpisodes !== null && progress < maxEpisodes ? (
                      <button
                        type="button"
                        onClick={() => handleProgressValue(maxEpisodes)}
                        className="inline-flex h-8 w-full items-center justify-center rounded-xl border border-line-strong bg-surface px-3 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-gold/65 hover:text-gold"
                      >
                        {t.detailModal.completeButton} ({maxEpisodes})
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right Column: Title, Status Pills, 1-10 Champagne Gold Score, Editorial Review */}
            <div className="flex min-w-0 flex-col gap-5">
              {/* Desktop Title Block */}
              <div className="hidden space-y-1.5 md:block">
                <h2
                  id="entry-detail-modal-title"
                  className="break-words font-display text-2xl font-extrabold leading-tight tracking-tight text-ink"
                >
                  {media.title}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {maxEpisodes !== null
                    ? `${maxEpisodes} ${
                        maxEpisodes === 1
                          ? t.detailModal.unitSingular
                          : t.detailModal.episodesPlural
                      }`
                    : t.detailModal.openEndedEpisodes}{' '}
                  · {t.detailModal.updatedOn} {formattedUpdated}
                </p>
              </div>

              {readOnly ? (
                <>
                  <div className="grid min-w-0 grid-cols-2 gap-3">
                    <div className="min-w-0 rounded-2xl border border-line bg-elevated/55 p-3.5">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        {t.detailModal.statusLabel}
                      </p>
                      <span
                        className={`mt-2 inline-flex h-6 max-w-full items-center truncate rounded-md border px-2 text-xs font-semibold leading-none ${ENTRY_STATUS_STYLES[entry.status]}`}
                      >
                        {statusLabels[entry.status]}
                      </span>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-gold/35 bg-gold-soft p-3.5">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-gold">
                        {t.detailModal.scoreLabel}
                      </p>
                      <p className="mt-2 truncate font-display text-lg font-extrabold tabular-nums text-gold">
                        {entry.score !== null ? `★ ${entry.score} / 10` : '—'}
                      </p>
                    </div>
                  </div>

                  {isTmdbTv && (isLoadingSeasons || seasonPosition) ? (
                    <div className="min-w-0 space-y-2.5 rounded-2xl border border-line bg-elevated/45 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            {t.detailModal.seasons.sectionTitle}
                          </h3>
                          {seasonPosition ? (
                            <span className="font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                              {seasonPosition.seasonProgressList.length}{' '}
                              {seasonPosition.seasonProgressList.length === 1
                                ? t.detailModal.seasons.seasonSingular
                                : t.detailModal.seasons.seasonPlural}
                              {totalMappedEpisodes !== null
                                ? ` · ${totalMappedEpisodes} ${t.detailModal.seasons.episodesLong}`
                                : ''}
                            </span>
                          ) : null}
                        </div>

                        {seasonPosition &&
                        seasonPosition.seasonProgressList.length > 4 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setIsSeasonsListExpanded((prev) => !prev)
                            }
                            aria-expanded={isSeasonsListExpanded}
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated"
                          >
                            <span>
                              {isSeasonsListExpanded
                                ? t.detailModal.seasons.collapseList
                                : t.detailModal.seasons.expandList}
                            </span>
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                              fill="none"
                              className={`h-3 w-3 transition-transform duration-200 ${
                                isSeasonsListExpanded ? 'rotate-180' : ''
                              }`}
                            >
                              <path
                                d="M4.25 6.25L8 10l3.75-3.75"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        ) : null}
                      </div>

                      {isLoadingSeasons ? (
                        <div
                          aria-label={t.detailModal.seasons.loadingLabel}
                          className="space-y-2"
                        >
                          <div className="velvet-shimmer h-10 w-full rounded-xl" />
                          <div className="velvet-shimmer h-10 w-full rounded-xl" />
                        </div>
                      ) : seasonPosition &&
                        (isSeasonsListExpanded ||
                          seasonPosition.seasonProgressList.length <= 4) ? (
                        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                          {seasonPosition.seasonProgressList.map((season) => {
                            const pct = Math.round(
                              (season.watchedInSeason / season.episodeCount) *
                                100,
                            );
                            const showCustomName = !isGenericSeasonName(
                              season.name,
                              season.seasonNumber,
                            );
                            return (
                              <div
                                key={season.seasonNumber}
                                className={`flex min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3 py-2 ${
                                  season.isCompleted
                                    ? 'border-status-completed/30 bg-status-completed-soft/25'
                                    : season.isCurrent
                                      ? 'border-accent/40 bg-accent-soft/40'
                                      : 'border-line bg-surface/75'
                                }`}
                              >
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    <span className="shrink-0 font-mono text-[11px] font-bold text-ink">
                                      {t.detailModal.seasons.shortPrefix}
                                      {season.seasonNumber}
                                    </span>
                                    {showCustomName ? (
                                      <span className="truncate text-xs text-ink-secondary">
                                        {season.name}
                                      </span>
                                    ) : null}
                                    {season.airYear ? (
                                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-ink-muted">
                                        {season.airYear}
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        season.isCompleted
                                          ? 'bg-status-completed'
                                          : 'bg-accent-bright'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span className="font-mono text-[11px] font-semibold tabular-nums text-ink-secondary">
                                    {season.watchedInSeason} /{' '}
                                    {season.episodeCount}
                                  </span>
                                  {season.isCompleted ? (
                                    <span
                                      aria-label={`${t.detailModal.seasons.completedSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-status-completed/40 bg-status-completed-soft text-status-completed"
                                    >
                                      <svg
                                        aria-hidden="true"
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        className="h-3 w-3"
                                      >
                                        <path
                                          d="M3.5 8.5l3 3 6-6.5"
                                          stroke="currentColor"
                                          strokeWidth="1.8"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      {t.detailModal.reviewReadOnlyTitle}
                    </h3>
                    <div className="relative overflow-hidden rounded-2xl border border-line bg-elevated/45 p-5">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 left-3 select-none font-display text-5xl leading-none text-accent/25"
                      >
                        &ldquo;
                      </span>
                      <p className="relative break-words pt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink">
                        {entry.review && entry.review.trim().length > 0
                          ? entry.review
                          : t.detailModal.emptyReviewReadOnly}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Status Selector Pills */}
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      {t.detailModal.statusLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {statusChoices.map((option) => {
                        const active = status === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleStatusSelect(option.value)}
                            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold leading-none whitespace-nowrap transition ${
                              active
                                ? 'border-accent bg-accent text-accent-ink shadow-xs'
                                : 'border-line-strong bg-elevated/70 text-ink hover:border-accent-bright/60 hover:bg-surface'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                active
                                  ? 'bg-accent-ink'
                                  : STATUS_DOT_CLASSES[option.value]
                              }`}
                            />
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* TMDB TV Seasons Breakdown & Quick Picker */}
                  {isTmdbTv && (isLoadingSeasons || seasonPosition) ? (
                    <div className="min-w-0 space-y-3 rounded-2xl border border-line bg-elevated/45 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            {t.detailModal.seasons.sectionTitle}
                          </span>
                          {seasonPosition ? (
                            <span className="font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                              {seasonPosition.seasonProgressList.length}{' '}
                              {seasonPosition.seasonProgressList.length === 1
                                ? t.detailModal.seasons.seasonSingular
                                : t.detailModal.seasons.seasonPlural}
                              {totalMappedEpisodes !== null
                                ? ` · ${totalMappedEpisodes} ${t.detailModal.seasons.episodesLong}`
                                : ''}
                            </span>
                          ) : null}
                        </div>

                        {seasonPosition &&
                        seasonPosition.seasonProgressList.length > 4 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setIsSeasonsListExpanded((prev) => !prev)
                            }
                            aria-expanded={isSeasonsListExpanded}
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated"
                          >
                            <span>
                              {isSeasonsListExpanded
                                ? t.detailModal.seasons.collapseList
                                : t.detailModal.seasons.expandList}
                            </span>
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 16 16"
                              fill="none"
                              className={`h-3 w-3 transition-transform duration-200 ${
                                isSeasonsListExpanded ? 'rotate-180' : ''
                              }`}
                            >
                              <path
                                d="M4.25 6.25L8 10l3.75-3.75"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        ) : null}
                      </div>

                      {isLoadingSeasons ? (
                        <div
                          aria-label={t.detailModal.seasons.loadingLabel}
                          className="space-y-2.5"
                        >
                          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                            <div className="velvet-shimmer h-10 rounded-xl" />
                            <div className="velvet-shimmer h-10 rounded-xl" />
                          </div>
                          <div className="velvet-shimmer h-10 w-full rounded-xl" />
                          <div className="velvet-shimmer h-10 w-full rounded-xl" />
                        </div>
                      ) : seasonPosition && displayedSeasonItem ? (
                        <>
                          {/* Quick Season + Episode Selectors */}
                          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                            <div className="min-w-0 space-y-1">
                              <label
                                htmlFor="detail-season-select"
                                className="block truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                              >
                                {t.detailModal.seasons.seasonSelectLabel}
                              </label>
                              <div className="relative min-w-0">
                                <select
                                  id="detail-season-select"
                                  value={displayedSeasonItem.seasonNumber}
                                  onChange={(event) =>
                                    handleSeasonSelect(
                                      Number(event.target.value),
                                    )
                                  }
                                  className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-line-strong bg-surface pl-3 pr-8 font-mono text-xs font-semibold text-ink shadow-xs transition focus:border-accent-bright focus:outline-none dark:bg-canvas"
                                >
                                  {seasonPosition.seasonProgressList.map(
                                    (season) => (
                                      <option
                                        key={season.seasonNumber}
                                        value={season.seasonNumber}
                                      >
                                        {t.detailModal.seasons.shortPrefix}
                                        {season.seasonNumber} —{' '}
                                        {season.episodeCount}{' '}
                                        {t.detailModal.seasons.episodesShort}
                                      </option>
                                    ),
                                  )}
                                </select>
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary"
                                >
                                  <path
                                    d="M4.25 6.25L8 10l3.75-3.75"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                            </div>

                            <div className="min-w-0 space-y-1">
                              <label
                                htmlFor="detail-episode-in-season-select"
                                className="block truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted"
                              >
                                {t.detailModal.seasons.episodeSelectLabel}
                              </label>
                              <div className="relative min-w-0">
                                <select
                                  id="detail-episode-in-season-select"
                                  value={displayedSeasonItem.watchedInSeason}
                                  onChange={(event) =>
                                    handleEpisodeInSeasonSelect(
                                      Number(event.target.value),
                                    )
                                  }
                                  className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-line-strong bg-surface pl-3 pr-8 font-mono text-xs font-semibold tabular-nums text-ink shadow-xs transition focus:border-accent-bright focus:outline-none dark:bg-canvas"
                                >
                                  {Array.from(
                                    {
                                      length:
                                        displayedSeasonItem.episodeCount + 1,
                                    },
                                    (_, epIndex) => (
                                      <option key={epIndex} value={epIndex}>
                                        {t.detailModal.seasons.episodeShort}.{' '}
                                        {epIndex}
                                      </option>
                                    ),
                                  )}
                                </select>
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary"
                                >
                                  <path
                                    d="M4.25 6.25L8 10l3.75-3.75"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                            </div>
                          </div>

                          {/* Visual Seasons List */}
                          {isSeasonsListExpanded ||
                          seasonPosition.seasonProgressList.length <= 4 ? (
                            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                              {seasonPosition.seasonProgressList.map(
                                (season) => {
                                  const pct = Math.round(
                                    (season.watchedInSeason /
                                      season.episodeCount) *
                                      100,
                                  );
                                  const showCustomName = !isGenericSeasonName(
                                    season.name,
                                    season.seasonNumber,
                                  );
                                  const canRewind =
                                    season.isCompleted &&
                                    season.seasonNumber ===
                                      lastCompletedSeasonNumber &&
                                    effectiveProgress <= season.endCumulative;

                                  return (
                                    <div
                                      key={season.seasonNumber}
                                      className={`flex min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3 py-2 transition ${
                                        season.isCompleted
                                          ? 'border-status-completed/30 bg-status-completed-soft/25'
                                          : season.isCurrent
                                            ? 'border-accent/40 bg-accent-soft/40'
                                            : 'border-line bg-surface/75'
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="flex min-w-0 items-center gap-1.5">
                                          <span className="shrink-0 font-mono text-[11px] font-bold text-ink">
                                            {t.detailModal.seasons.shortPrefix}
                                            {season.seasonNumber}
                                          </span>
                                          {showCustomName ? (
                                            <span className="truncate text-xs text-ink-secondary">
                                              {season.name}
                                            </span>
                                          ) : null}
                                          {season.airYear ? (
                                            <span className="shrink-0 font-mono text-[10px] tabular-nums text-ink-muted">
                                              {season.airYear}
                                            </span>
                                          ) : null}
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                                          <div
                                            className={`h-full rounded-full transition-all duration-300 ${
                                              season.isCompleted
                                                ? 'bg-status-completed'
                                                : 'bg-accent-bright'
                                            }`}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                      </div>

                                      <div className="flex shrink-0 items-center gap-2">
                                        <span className="font-mono text-[11px] font-semibold tabular-nums text-ink-secondary">
                                          {season.watchedInSeason} /{' '}
                                          {season.episodeCount}
                                        </span>

                                        {!season.isCompleted ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleProgressValue(
                                                toCumulativeProgress(
                                                  season.seasonNumber,
                                                  season.episodeCount,
                                                  seasons,
                                                  maxEpisodes,
                                                ),
                                              )
                                            }
                                            aria-label={`${t.detailModal.seasons.completeSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                            title={`${t.detailModal.seasons.completeSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                            className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface px-2.5 text-[11px] font-semibold leading-none text-ink shadow-xs transition hover:border-status-completed/60 hover:bg-status-completed-soft hover:text-status-completed active:scale-95"
                                          >
                                            <svg
                                              aria-hidden="true"
                                              viewBox="0 0 16 16"
                                              fill="none"
                                              className="h-3.5 w-3.5"
                                            >
                                              <path
                                                d="M3.5 8.5l3 3 6-6.5"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                              />
                                            </svg>
                                          </button>
                                        ) : canRewind ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleProgressValue(
                                                season.startCumulative - 1,
                                              )
                                            }
                                            aria-label={`${t.detailModal.seasons.rewindSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                            title={`${t.detailModal.seasons.rewindSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                            className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-status-completed/45 bg-status-completed-soft px-2.5 text-[11px] font-semibold leading-none text-status-completed transition hover:border-line-strong hover:bg-surface hover:text-ink active:scale-95"
                                          >
                                            <svg
                                              aria-hidden="true"
                                              viewBox="0 0 16 16"
                                              fill="none"
                                              className="h-3.5 w-3.5"
                                            >
                                              <path
                                                d="M3.5 8.5l3 3 6-6.5"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                              />
                                            </svg>
                                          </button>
                                        ) : (
                                          <span
                                            aria-label={`${t.detailModal.seasons.completedSeasonAriaPrefix} ${t.detailModal.seasons.shortPrefix}${season.seasonNumber}`}
                                            className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-status-completed/35 bg-status-completed-soft/75 px-2.5 text-[11px] font-semibold leading-none text-status-completed"
                                          >
                                            <svg
                                              aria-hidden="true"
                                              viewBox="0 0 16 16"
                                              fill="none"
                                              className="h-3.5 w-3.5"
                                            >
                                              <path
                                                d="M3.5 8.5l3 3 6-6.5"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                              />
                                            </svg>
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                },
                              )}
                            </div>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Interactive 1–10 Score Selector (Champagne Gold glow) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                        {t.detailModal.scoreLabel}
                      </span>
                      <div className="flex items-center gap-2.5">
                        {score !== null ? (
                          <span className="font-mono text-xs font-bold tabular-nums text-gold">
                            ★ {score} / 10
                          </span>
                        ) : null}
                        {score !== null ? (
                          <button
                            type="button"
                            onClick={() => setScore(null)}
                            className="text-xs font-semibold text-accent-bright transition hover:underline"
                          >
                            {t.detailModal.clearScore}
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                      {SCORE_SCALE.map((value) => {
                        const selected = score === value;
                        const isFilledRange = score !== null && value <= score;
                        return (
                          <motion.button
                            key={value}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            aria-pressed={selected}
                            onClick={() => setScore(selected ? null : value)}
                            className={`inline-flex h-10 items-center justify-center rounded-xl border font-mono text-xs font-bold leading-none tabular-nums transition ${
                              selected
                                ? 'border-gold bg-gold-soft text-gold shadow-[0_0_16px_-4px_rgba(234,179,75,0.65)] ring-1 ring-gold/50'
                                : isFilledRange
                                  ? 'border-gold/50 bg-gold-soft/50 text-gold'
                                  : 'border-line-strong bg-elevated/70 text-ink hover:border-gold/60 hover:text-gold'
                            }`}
                          >
                            {value}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Editorial Review Textarea */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="detail-review-textarea"
                        className="text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                      >
                        {t.detailModal.reviewLabel}
                      </label>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          review.length > MAX_REVIEW_LENGTH
                            ? 'text-status-dropped'
                            : 'text-ink-muted'
                        }`}
                      >
                        {review.length} / {MAX_REVIEW_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="detail-review-textarea"
                      rows={4}
                      maxLength={MAX_REVIEW_LENGTH}
                      value={review}
                      onChange={(event) => {
                        setReview(event.target.value);
                        setValidationError(null);
                      }}
                      placeholder={t.detailModal.reviewPlaceholder}
                      className="w-full resize-y rounded-2xl border border-line-strong bg-canvas p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none"
                    />
                  </div>

                  {validationError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 py-2.5 text-xs font-medium text-status-dropped"
                    >
                      {validationError}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Clean Action Footer */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-line bg-elevated/45 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:py-4">
          {readOnly ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink transition hover:bg-accent-hover sm:ml-auto sm:w-auto"
            >
              {t.detailModal.close}
            </button>
          ) : (
            <>
              {confirmingDelete ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-dropped/30 bg-status-dropped-soft/50 p-2.5 sm:justify-start sm:border-0 sm:bg-transparent sm:p-0">
                  <span className="text-xs font-semibold text-status-dropped">
                    {t.detailModal.confirmDeleteQuestion}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-status-dropped px-3.5 text-xs font-semibold leading-none whitespace-nowrap text-white transition hover:opacity-90"
                    >
                      {t.detailModal.confirmDeleteYes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-3.5 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated"
                    >
                      {t.detailModal.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-xl border border-status-dropped/45 bg-status-dropped-soft/50 px-3.5 text-xs font-semibold leading-none whitespace-nowrap text-status-dropped transition hover:border-status-dropped hover:bg-status-dropped hover:text-white sm:w-auto"
                >
                  {t.detailModal.deleteButton}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-xs font-semibold leading-none whitespace-nowrap text-ink transition hover:border-accent-bright/60 hover:bg-elevated"
                >
                  {t.detailModal.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink shadow-xs transition hover:bg-accent-hover"
                >
                  {t.detailModal.save}
                </button>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function EntryDetailModal({
  entry,
  readOnly = false,
  onClose,
  onSave,
  onDelete,
}: EntryDetailModalProps) {
  return (
    <AnimatePresence>
      {entry ? (
        <EntryDetailModalContent
          key={`${entry.id}:${entry.updatedAt}:${readOnly ? 'ro' : 'rw'}`}
          entry={entry}
          readOnly={readOnly}
          onClose={onClose}
          onSave={onSave}
          onDelete={onDelete}
        />
      ) : null}
    </AnimatePresence>
  );
}
