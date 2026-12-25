'use client';

import Image from 'next/image';
import type { EntryStatus, MediaType, UserEntryDTO } from '@/types/media';

export interface EntryOptimisticPatch {
  status?: EntryStatus;
  progress?: number;
  score?: number | null;
}

interface EntryCardProps {
  entry: UserEntryDTO;
  onUpdate: (entryId: string, patch: EntryOptimisticPatch) => void;
  onDelete: (entryId: string) => void;
}

const STATUS_OPTIONS: { value: EntryStatus; label: string }[] = [
  { value: 'watching', label: 'A ver' },
  { value: 'completed', label: 'Concluído' },
  { value: 'planned', label: 'Planeado' },
  { value: 'dropped', label: 'Abandonado' },
];

const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  movie: 'Filme',
  tv: 'Série',
  anime: 'Anime',
};

const SCORE_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export function EntryCard({ entry, onUpdate, onDelete }: EntryCardProps) {
  const { media } = entry;
  const maxEpisodes = media.totalEpisodes;
  const canDecrement = entry.progress > 0;
  const canIncrement = maxEpisodes === null || entry.progress < maxEpisodes;

  const progressPercentage =
    maxEpisodes && maxEpisodes > 0
      ? Math.min(100, Math.round((entry.progress / maxEpisodes) * 100))
      : null;

  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 transition hover:border-zinc-700/90">
      <div className="flex gap-3.5">
        <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-950">
          {media.posterUrl ? (
            <Image
              src={media.posterUrl}
              alt={media.title}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-center text-[10px] text-zinc-600">
              Sem capa
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-100">
              {media.title}
            </h3>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label={`Remover ${media.title}`}
              className="shrink-0 rounded-md px-1.5 py-0.5 text-xs text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
            >
              Remover
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-300">
              {MEDIA_TYPE_LABELS[media.type]}
            </span>
            {media.releaseYear ? <span>{media.releaseYear}</span> : null}
            <span className="uppercase text-[10px] tracking-wide text-zinc-500">
              · {media.source}
            </span>
          </div>

          <div className="pt-1">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Progresso</span>
              <span className="font-mono text-zinc-200">
                {entry.progress}
                {maxEpisodes !== null ? ` / ${maxEpisodes}` : ' ep.'}
              </span>
            </div>
            {progressPercentage !== null ? (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-150"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 border-t border-zinc-800/80 pt-3 sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canDecrement}
            onClick={() =>
              onUpdate(entry.id, { progress: Math.max(0, entry.progress - 1) })
            }
            aria-label={`Diminuir progresso de ${media.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-xs font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            -1
          </button>
          <button
            type="button"
            disabled={!canIncrement}
            onClick={() =>
              onUpdate(entry.id, { progress: entry.progress + 1 })
            }
            aria-label={`Aumentar progresso de ${media.title}`}
            className="inline-flex h-8 px-2.5 items-center justify-center rounded-lg bg-indigo-500 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +1
          </button>
        </div>

        <select
          aria-label={`Estado de ${media.title}`}
          value={entry.status}
          onChange={(event) =>
            onUpdate(entry.id, { status: event.target.value as EntryStatus })
          }
          className="h-8 rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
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
            onUpdate(entry.id, {
              score: rawValue === '' ? null : Number(rawValue),
            });
          }}
          className="h-8 rounded-lg border border-zinc-800 bg-zinc-950 px-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Sem nota</option>
          {SCORE_OPTIONS.map((scoreValue) => (
            <option key={scoreValue} value={String(scoreValue)}>
              ★ {scoreValue}/10
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
