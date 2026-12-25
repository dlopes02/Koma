import type {
  EntryStatus,
  MediaType,
  UserProfileStatsDTO,
} from '@/types/media';

interface ProfileStatsPanelProps {
  stats: UserProfileStatsDTO;
}

const TYPE_SEGMENTS: {
  key: MediaType;
  label: string;
  barClass: string;
  dotClass: string;
}[] = [
  {
    key: 'movie',
    label: 'Filmes',
    barClass: 'bg-amber-400',
    dotClass: 'bg-amber-400',
  },
  {
    key: 'tv',
    label: 'Séries',
    barClass: 'bg-sky-400',
    dotClass: 'bg-sky-400',
  },
  {
    key: 'anime',
    label: 'Anime',
    barClass: 'bg-violet-400',
    dotClass: 'bg-violet-400',
  },
];

const STATUS_SEGMENTS: {
  key: EntryStatus;
  label: string;
  barClass: string;
  dotClass: string;
}[] = [
  {
    key: 'watching',
    label: 'A ver',
    barClass: 'bg-indigo-400',
    dotClass: 'bg-indigo-400',
  },
  {
    key: 'completed',
    label: 'Concluídos',
    barClass: 'bg-emerald-400',
    dotClass: 'bg-emerald-400',
  },
  {
    key: 'planned',
    label: 'Planeados',
    barClass: 'bg-zinc-400',
    dotClass: 'bg-zinc-400',
  },
  {
    key: 'dropped',
    label: 'Abandonados',
    barClass: 'bg-rose-400',
    dotClass: 'bg-rose-400',
  },
];

function computePercentage(part: number, total: number): number {
  if (total <= 0 || part <= 0) {
    return 0;
  }
  return Math.round((part / total) * 100);
}

export function ProfileStatsPanel({ stats }: ProfileStatsPanelProps) {
  const maxScoreCount = Math.max(
    1,
    ...stats.scoreDistribution.map((bucket) => bucket.count),
  );

  return (
    <section
      aria-label="Estatísticas da biblioteca"
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-4 sm:p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Total de Obras
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-50 sm:text-3xl">
            {stats.totalEntries}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Na biblioteca unificada
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-4 sm:p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Concluídas
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-300 sm:text-3xl">
            {stats.byStatus.completed}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-zinc-500">
            {computePercentage(stats.byStatus.completed, stats.totalEntries)}% do total
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-4 sm:p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Episódios Vistos
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-zinc-50 sm:text-3xl">
            {stats.totalEpisodesWatched.toLocaleString('pt-PT')}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Progresso acumulado
          </p>
        </div>

        <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-zinc-900/60 to-zinc-900/60 p-4 sm:p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-amber-300/80">
            Nota Média
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <p className="font-mono text-2xl font-semibold tabular-nums text-amber-300 sm:text-3xl">
              {stats.averageScore !== null
                ? stats.averageScore.toFixed(2)
                : '—'}
            </p>
            {stats.averageScore !== null ? (
              <span className="font-mono text-xs text-zinc-400">/ 10</span>
            ) : null}
          </div>
          <p className="mt-1 font-mono text-xs tabular-nums text-zinc-400">
            {stats.ratedCount}{' '}
            {stats.ratedCount === 1 ? 'obra avaliada' : 'obras avaliadas'}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 lg:col-span-7">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Distribuição por Formato
              </h2>
              <span className="font-mono text-xs tabular-nums text-zinc-500">
                {stats.totalEntries} obras
              </span>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
              {stats.totalEntries > 0 ? (
                TYPE_SEGMENTS.map((segment) => {
                  const count = stats.byType[segment.key];
                  if (count <= 0) {
                    return null;
                  }
                  const widthPct = (count / stats.totalEntries) * 100;
                  return (
                    <div
                      key={segment.key}
                      title={`${segment.label}: ${count} (${computePercentage(count, stats.totalEntries)}%)`}
                      className={`${segment.barClass} h-full transition-all`}
                      style={{ width: `${widthPct}%` }}
                    />
                  );
                })
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs">
              {TYPE_SEGMENTS.map((segment) => {
                const count = stats.byType[segment.key];
                const pct = computePercentage(count, stats.totalEntries);
                return (
                  <div key={segment.key} className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${segment.dotClass}`}
                    />
                    <span className="text-zinc-300">{segment.label}</span>
                    <span className="font-mono tabular-nums text-zinc-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-zinc-800/70 pt-4 space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Distribuição por Estado
            </h2>

            <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-800/90">
              {stats.totalEntries > 0 ? (
                STATUS_SEGMENTS.map((segment) => {
                  const count = stats.byStatus[segment.key];
                  if (count <= 0) {
                    return null;
                  }
                  const widthPct = (count / stats.totalEntries) * 100;
                  return (
                    <div
                      key={segment.key}
                      title={`${segment.label}: ${count}`}
                      className={`${segment.barClass} h-full transition-all`}
                      style={{ width: `${widthPct}%` }}
                    />
                  );
                })
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
              {STATUS_SEGMENTS.map((segment) => (
                <div
                  key={segment.key}
                  className="flex items-center justify-between rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${segment.dotClass}`}
                    />
                    {segment.label}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-zinc-100">
                    {stats.byStatus[segment.key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Distribuição de Notas (1–10)
            </h2>
            <span className="font-mono text-xs tabular-nums text-zinc-500">
              {stats.ratedCount} notas
            </span>
          </div>

          <div
            role="img"
            aria-label="Histograma de distribuição de notas de 1 a 10"
            className="mt-5 grid h-36 grid-cols-10 items-end gap-1.5 pt-4"
          >
            {stats.scoreDistribution.map((bucket) => {
              const heightPercent =
                bucket.count > 0
                  ? Math.max(10, Math.round((bucket.count / maxScoreCount) * 100))
                  : 4;

              return (
                <div
                  key={bucket.score}
                  title={`Nota ${bucket.score}/10: ${bucket.count} ${bucket.count === 1 ? 'obra' : 'obras'}`}
                  className="group flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="font-mono text-[10px] tabular-nums text-zinc-500 opacity-0 transition group-hover:opacity-100">
                    {bucket.count}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[22px] rounded-t-md transition-all ${
                        bucket.count > 0
                          ? 'bg-gradient-to-t from-amber-500/70 to-amber-300 group-hover:from-amber-400 group-hover:to-amber-200'
                          : 'bg-zinc-800/70'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {bucket.score}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
