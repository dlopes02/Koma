'use client';

import Image from 'next/image';
import type { EntryStatus, MediaType, UserEntryDTO } from '@/types/media';

export interface EntryOptimisticPatch {
  status?: EntryStatus;
  progress?: number;
  score?: number | null;
  review?: string | null;
}

interface EntryCardProps {
  entry: UserEntryDTO;
  readOnly?: boolean;
  onUpdate?: (entryId: string, patch: EntryOptimisticPatch) => void;
  onOpenDetail?: (entry: UserEntryDTO) => void;
}

export const ENTRY_STATUS_LABELS: Record<EntryStatus, string> = {
  watching: 'A ver',
  completed: 'Concluído',
  planned: 'Planeado',
  dropped: 'Abandonado',
};

export const ENTRY_STATUS_STYLES: Record<EntryStatus, string> = {
  watching: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  completed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  planned: 'border-zinc-700/80 bg-zinc-800/70 text-zinc-300',
  dropped: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  movie: 'Filme',
  tv: 'Série',
  anime: 'Anime',
};

export const MEDIA_TYPE_BADGE_STYLES: Record<MediaType, string> = {
  movie: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  tv: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  anime: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
};

const STATUS_OPTIONS: { value: EntryStatus; label: string }[] = [
  { value: 'watching', label: 'A ver' },
  { value: 'completed', label: 'Concluído' },
  { value: 'planned', label: 'Planeado' },
  { value: 'dropped', label: 'Abandonado' },
];

const SCORE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export function EntryCard({
  entry,
  readOnly = false,
  onUpdate,
  onOpenDetail,
}: EntryCardProps) {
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

  const canOpenDetail = Boolean(onOpenDetail) && (!readOnly || hasReview);

  return (
    <article className="group flex h-full flex-col justify-between gap-3.5 rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-4 shadow-sm shadow-black/30 transition duration-150 hover:border-zinc-700/90 hover:bg-zinc-900/80">
      <div className="flex gap-3.5">
        <button
          type="button"
          disabled={!canOpenDetail}
          onClick={() => onOpenDetail?.(entry)}
          aria-label={
            canOpenDetail
              ? readOnly
                ? `Ler nota sobre ${media.title}`
                : `Ver detalhes e editar ${media.title}`
              : media.title
          }
          className={`relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950 text-left ${
            canOpenDetail
              ? 'cursor-pointer transition group-hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70'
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
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              <span>Koma</span>
              <span className="text-[9px] text-zinc-700">Sem capa</span>
            </div>
          )}

          {entry.score !== null ? (
            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md border border-amber-400/30 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-amber-300 backdrop-blur-sm">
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
                  className="line-clamp-2 text-left text-sm font-semibold leading-snug text-zinc-100 transition hover:text-amber-200 focus-visible:outline-none focus-visible:underline"
                >
                  {media.title}
                </button>
              ) : (
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100">
                  {media.title}
                </h3>
              )}

              {!readOnly && onOpenDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenDetail(entry)}
                  aria-label={`Abrir detalhes de ${media.title}`}
                  title="Editar nota, review ou detalhes"
                  className="shrink-0 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-2 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
                >
                  Detalhes
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${MEDIA_TYPE_BADGE_STYLES[media.type]}`}
              >
                {MEDIA_TYPE_LABELS[media.type]}
              </span>

              {readOnly ? (
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${ENTRY_STATUS_STYLES[entry.status]}`}
                >
                  {ENTRY_STATUS_LABELS[entry.status]}
                </span>
              ) : null}

              {media.releaseYear ? (
                <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {media.releaseYear}
                </span>
              ) : null}

              <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                · {media.source}
              </span>

              {hasReview ? (
                <span
                  title="Contém nota/review escrita"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-700/70 bg-zinc-800/60 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="h-2.5 w-2.5 text-amber-300"
                  >
                    <path
                      d="M3 4.5h10M3 8h10M3 11.5h6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Review
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Progresso</span>
              <span className="font-mono text-xs font-medium tabular-nums text-zinc-200">
                {entry.progress}
                {maxEpisodes !== null ? ` / ${maxEpisodes}` : ' ep.'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  entry.status === 'completed'
                    ? 'bg-emerald-400'
                    : 'bg-indigo-400'
                }`}
                style={{
                  width: `${
                    progressPercentage !== null
                      ? progressPercentage
                      : entry.progress > 0
                        ? 35
                        : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {readOnly ? (
        hasReview ? (
          <div className="flex items-center justify-between gap-3 border-t border-zinc-800/70 pt-2.5">
            <p className="line-clamp-1 flex-1 text-xs italic text-zinc-400">
              &ldquo;{entry.review}&rdquo;
            </p>
            {onOpenDetail ? (
              <button
                type="button"
                onClick={() => onOpenDetail(entry)}
                className="shrink-0 text-xs font-medium text-amber-300 transition hover:text-amber-200"
              >
                Ler review
              </button>
            ) : null}
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-t border-zinc-800/80 pt-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canDecrement}
              onClick={() =>
                onUpdate?.(entry.id, {
                  progress: Math.max(0, entry.progress - 1),
                })
              }
              aria-label={`Diminuir progresso de ${media.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 font-mono text-xs font-semibold tabular-nums text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-35"
            >
              -1
            </button>
            <button
              type="button"
              disabled={!canIncrement}
              onClick={() =>
                onUpdate?.(entry.id, { progress: entry.progress + 1 })
              }
              aria-label={`Aumentar progresso de ${media.title}`}
              className="inline-flex h-8 items-center justify-center rounded-lg bg-zinc-100 px-2.5 font-mono text-xs font-semibold tabular-nums text-zinc-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-35"
            >
              +1
            </button>
          </div>

          <select
            aria-label={`Estado de ${media.title}`}
            value={entry.status}
            onChange={(event) =>
              onUpdate?.(entry.id, {
                status: event.target.value as EntryStatus,
              })
            }
            className="h-8 min-w-0 rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200 transition focus:border-amber-400/70 focus:outline-none"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label={`Classificação de ${media.title}`}
            value={entry.score === null ? '' : String(entry.score)}
            onChange={(event) => {
              const rawValue = event.target.value;
              onUpdate?.(entry.id, {
                score: rawValue === '' ? null : Number(rawValue),
              });
            }}
            className="h-8 rounded-lg border border-zinc-800 bg-zinc-950 px-2 font-mono text-xs tabular-nums text-zinc-200 transition focus:border-amber-400/70 focus:outline-none"
          >
            <option value="">Nota</option>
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
