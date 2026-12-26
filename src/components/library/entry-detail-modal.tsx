'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/components/providers/preferences-provider';
import type { EntryStatus, MediaType, UserEntryDTO } from '@/types/media';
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

  function handleProgressValue(nextValue: number) {
    const clampedMin = Math.max(0, Math.trunc(nextValue));
    const clamped =
      maxEpisodes !== null ? Math.min(maxEpisodes, clampedMin) : clampedMin;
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-detail-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="koma-modal-panel flex max-h-[92vh] w-full min-w-0 max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-line-strong bg-surface text-ink shadow-2xl sm:rounded-3xl">
        {/* Ambient Blur Cinema Header */}
        <div className="relative overflow-hidden border-b border-line bg-elevated/60 p-4 sm:p-6">
          {media.posterUrl ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <Image
                src={media.posterUrl}
                alt=""
                fill
                sizes="640px"
                className="scale-115 object-cover opacity-25 blur-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/75 to-surface/45" />
            </div>
          ) : (
            <div className="bg-koma-glow pointer-events-none absolute inset-0 opacity-70" />
          )}

          <div className="relative flex min-w-0 items-start justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
              <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-xl border border-line-strong bg-elevated shadow-lg sm:w-22">
                {media.posterUrl ? (
                  <Image
                    src={media.posterUrl}
                    alt={media.title}
                    fill
                    sizes="88px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.library.card.noPoster}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5 pt-0.5 sm:space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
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

                <h2
                  id="entry-detail-modal-title"
                  className="break-words font-display text-lg font-extrabold leading-snug tracking-tight text-ink sm:text-2xl"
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
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={t.detailModal.closeAria}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface/90 p-0 text-xs font-semibold leading-none text-ink-secondary transition hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto sm:px-3"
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
        </div>

        <div className="min-w-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {readOnly ? (
            <>
              <div className="grid min-w-0 grid-cols-[repeat(3,minmax(0,1fr))] gap-2 sm:gap-3">
                <div className="min-w-0 rounded-2xl border border-line bg-elevated/55 p-2.5 sm:p-3.5">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.detailModal.statusLabel}
                  </p>
                  <span
                    className={`mt-2 inline-flex h-6 max-w-full items-center truncate rounded-md border px-1.5 text-[11px] font-semibold leading-none sm:px-2 sm:text-xs ${ENTRY_STATUS_STYLES[entry.status]}`}
                  >
                    {statusLabels[entry.status]}
                  </span>
                </div>

                <div className="min-w-0 rounded-2xl border border-line bg-elevated/55 p-2.5 sm:p-3.5">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    {t.library.card.progressLabel}
                  </p>
                  <p className="mt-2 truncate font-mono text-xs font-bold tabular-nums text-ink sm:text-sm">
                    {entry.progress}
                    {maxEpisodes !== null
                      ? ` / ${maxEpisodes}`
                      : ` ${t.library.card.episodesShort}`}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-gold/30 bg-gold-soft p-2.5 sm:p-3.5">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-gold">
                    {t.detailModal.scoreLabel}
                  </p>
                  <p className="mt-2 truncate font-mono text-xs font-bold tabular-nums text-gold sm:text-sm">
                    {entry.score !== null ? `★ ${entry.score} / 10` : '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  {t.detailModal.reviewReadOnlyTitle}
                </h3>
                <div className="break-words rounded-2xl border border-line bg-elevated/45 p-4 text-sm leading-relaxed whitespace-pre-wrap text-ink">
                  {entry.review && entry.review.trim().length > 0
                    ? entry.review
                    : t.detailModal.emptyReviewReadOnly}
                </div>
              </div>
            </>
          ) : (
            <>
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
                        className={`inline-flex h-10 items-center justify-center rounded-xl border px-3 text-xs font-semibold leading-none whitespace-nowrap transition ${
                          active
                            ? 'border-accent bg-accent text-accent-ink shadow-xs'
                            : 'border-line bg-elevated/55 text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="detail-progress-input"
                  className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-secondary"
                >
                  <span>{t.detailModal.progressLabel}</span>
                  {maxEpisodes !== null ? (
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                      {t.detailModal.maxLabel}: {maxEpisodes}
                    </span>
                  ) : null}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={progress <= 0}
                    onClick={() => handleProgressValue(progress - 1)}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elevated font-mono text-xs font-bold leading-none text-ink transition hover:border-line-strong disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    −1
                  </button>
                  <input
                    id="detail-progress-input"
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
                    className="h-10 w-28 rounded-xl border border-line bg-canvas px-3 text-center font-mono text-sm font-bold tabular-nums text-ink focus:border-accent-bright focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={maxEpisodes !== null && progress >= maxEpisodes}
                    onClick={() => handleProgressValue(progress + 1)}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-4 font-mono text-xs font-bold leading-none text-accent-ink transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +1
                  </button>
                  {maxEpisodes !== null && progress < maxEpisodes ? (
                    <button
                      type="button"
                      onClick={() => handleProgressValue(maxEpisodes)}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elevated/70 px-3.5 text-xs font-semibold leading-none whitespace-nowrap text-ink-secondary transition hover:border-line-strong hover:text-ink sm:ml-auto"
                    >
                      {t.detailModal.completeButton} ({maxEpisodes})
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    {t.detailModal.scoreLabel}
                  </span>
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
                <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                  {SCORE_SCALE.map((value) => {
                    const selected = score === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setScore(selected ? null : value)}
                        className={`inline-flex h-9 items-center justify-center rounded-xl border font-mono text-xs font-bold leading-none tabular-nums transition ${
                          selected
                            ? 'border-gold bg-gold-soft text-gold shadow-xs'
                            : 'border-line bg-elevated/55 text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>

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
                  className="w-full resize-y rounded-2xl border border-line bg-canvas p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted transition focus:border-accent-bright focus:outline-none"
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

        <div className="flex flex-col gap-3 border-t border-line bg-elevated/45 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:py-4">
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
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface px-3.5 text-xs font-medium leading-none whitespace-nowrap text-ink-secondary hover:text-ink"
                    >
                      {t.detailModal.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex h-10 w-full shrink-0 items-center justify-center rounded-xl border border-status-dropped/35 bg-status-dropped-soft px-3.5 text-xs font-semibold leading-none whitespace-nowrap text-status-dropped transition hover:border-status-dropped/65 sm:w-auto"
                >
                  {t.detailModal.deleteButton}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold leading-none whitespace-nowrap text-ink-secondary transition hover:border-line-strong hover:text-ink"
                >
                  {t.detailModal.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-xs font-semibold leading-none whitespace-nowrap text-accent-ink transition hover:bg-accent-hover"
                >
                  {t.detailModal.save}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function EntryDetailModal({
  entry,
  readOnly = false,
  onClose,
  onSave,
  onDelete,
}: EntryDetailModalProps) {
  if (!entry) {
    return null;
  }

  return (
    <EntryDetailModalContent
      key={`${entry.id}:${entry.updatedAt}:${readOnly ? 'ro' : 'rw'}`}
      entry={entry}
      readOnly={readOnly}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}
