'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { EntryStatus, UserEntryDTO } from '@/types/media';
import {
  ENTRY_STATUS_LABELS,
  ENTRY_STATUS_STYLES,
  MEDIA_TYPE_BADGE_STYLES,
  MEDIA_TYPE_LABELS,
  type EntryOptimisticPatch,
} from './entry-card';

interface EntryDetailModalProps {
  entry: UserEntryDTO | null;
  readOnly?: boolean;
  onClose: () => void;
  onSave?: (entryId: string, patch: EntryOptimisticPatch) => void;
  onDelete?: (entryId: string) => void;
}

const STATUS_CHOICES: { value: EntryStatus; label: string }[] = [
  { value: 'watching', label: 'A ver' },
  { value: 'completed', label: 'Concluído' },
  { value: 'planned', label: 'Planeado' },
  { value: 'dropped', label: 'Abandonado' },
];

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
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [status, setStatus] = useState<EntryStatus>(entry.status);
  const [progress, setProgress] = useState<number>(entry.progress);
  const [score, setScore] = useState<number | null>(entry.score);
  const [review, setReview] = useState<string>(entry.review ?? '');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { media } = entry;
  const maxEpisodes = media.totalEpisodes;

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
    if (maxEpisodes !== null && clamped === maxEpisodes && status !== 'completed') {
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
        `O progresso máximo para esta obra é ${maxEpisodes} episódios.`,
      );
      return;
    }

    const trimmedReview = review.trim();
    if (trimmedReview.length > MAX_REVIEW_LENGTH) {
      setValidationError(
        `A review não pode exceder ${MAX_REVIEW_LENGTH} caracteres.`,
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

  const formattedUpdated = new Intl.DateTimeFormat('pt-PT', {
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800/90 bg-zinc-950 text-zinc-100 shadow-2xl shadow-black/80 sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800/80 bg-zinc-900/40 p-5">
          <div className="flex gap-4">
            <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {media.posterUrl ? (
                <Image
                  src={media.posterUrl}
                  alt={media.title}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] uppercase tracking-wider text-zinc-600">
                  Sem capa
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${MEDIA_TYPE_BADGE_STYLES[media.type]}`}
                >
                  {MEDIA_TYPE_LABELS[media.type]}
                </span>
                {media.releaseYear ? (
                  <span className="font-mono text-xs tabular-nums text-zinc-400">
                    {media.releaseYear}
                  </span>
                ) : null}
                <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  {media.source}
                </span>
              </div>

              <h2
                id="entry-detail-modal-title"
                className="text-lg font-semibold leading-snug text-zinc-50"
              >
                {media.title}
              </h2>

              <p className="text-xs text-zinc-400">
                {maxEpisodes !== null
                  ? `${maxEpisodes} ${maxEpisodes === 1 ? 'episódio / unidade' : 'episódios totais'}`
                  : 'Total de episódios em aberto'}{' '}
                · Atualizado a {formattedUpdated}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            Esc
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {readOnly ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Estado
                  </p>
                  <span
                    className={`mt-1.5 inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${ENTRY_STATUS_STYLES[entry.status]}`}
                  >
                    {ENTRY_STATUS_LABELS[entry.status]}
                  </span>
                </div>

                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Progresso
                  </p>
                  <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-zinc-100">
                    {entry.progress}
                    {maxEpisodes !== null ? ` / ${maxEpisodes}` : ' ep.'}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Nota
                  </p>
                  <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-amber-300">
                    {entry.score !== null ? `★ ${entry.score} / 10` : '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Nota & Review
                </h3>
                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-sm leading-relaxed whitespace-pre-wrap text-zinc-200">
                  {entry.review && entry.review.trim().length > 0
                    ? entry.review
                    : 'Sem review escrita para esta obra.'}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <span className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Estado na biblioteca
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {STATUS_CHOICES.map((option) => {
                    const active = status === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleStatusSelect(option.value)}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          active
                            ? 'border-zinc-100 bg-zinc-100 text-zinc-950'
                            : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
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
                  className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400"
                >
                  <span>Progresso de episódios</span>
                  {maxEpisodes !== null ? (
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                      Máx: {maxEpisodes}
                    </span>
                  ) : null}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={progress <= 0}
                    onClick={() => handleProgressValue(progress - 1)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 font-mono text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    -1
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
                    className="h-10 w-28 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-center font-mono text-sm tabular-nums text-zinc-100 focus:border-amber-400/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={maxEpisodes !== null && progress >= maxEpisodes}
                    onClick={() => handleProgressValue(progress + 1)}
                    className="inline-flex h-10 px-3.5 items-center justify-center rounded-xl bg-zinc-100 font-mono text-xs font-semibold text-zinc-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +1
                  </button>
                  {maxEpisodes !== null && progress < maxEpisodes ? (
                    <button
                      type="button"
                      onClick={() => handleProgressValue(maxEpisodes)}
                      className="ml-auto rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
                    >
                      Concluir ({maxEpisodes})
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Classificação (1–10)
                  </span>
                  {score !== null ? (
                    <button
                      type="button"
                      onClick={() => setScore(null)}
                      className="text-xs text-zinc-400 transition hover:text-zinc-200"
                    >
                      Limpar nota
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
                        onClick={() => setScore(selected ? null : value)}
                        className={`h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums transition ${
                          selected
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100'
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
                    className="text-xs font-medium uppercase tracking-wider text-zinc-400"
                  >
                    Review / Notas pessoais
                  </label>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      review.length > MAX_REVIEW_LENGTH
                        ? 'text-red-400'
                        : 'text-zinc-500'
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
                  placeholder="Escreve a tua crítica, apontamentos ou episódio favorito (visível no teu perfil público)…"
                  className="w-full resize-y rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400/70 focus:outline-none"
                />
              </div>

              {validationError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                >
                  {validationError}
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 bg-zinc-900/40 px-5 py-4">
          {readOnly ? (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Fechar
            </button>
          ) : (
            <>
              {confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">
                    Confirmar remoção?
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
                  >
                    Sim, remover
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/15"
                >
                  Remover da biblioteca
                </button>
              )}

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="rounded-xl bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-200"
                >
                  Guardar nota/review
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
