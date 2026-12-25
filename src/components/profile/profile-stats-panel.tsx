'use client';

import { useI18n } from '@/components/providers/preferences-provider';
import type {
  EntryStatus,
  MediaType,
  UserProfileStatsDTO,
} from '@/types/media';

interface ProfileStatsPanelProps {
  stats: UserProfileStatsDTO;
}

function computePercentage(part: number, total: number): number {
  if (total <= 0 || part <= 0) {
    return 0;
  }
  return Math.round((part / total) * 100);
}

export function ProfileStatsPanel({ stats }: ProfileStatsPanelProps) {
  const { t, intlLocale } = useI18n();
  const maxScoreCount = Math.max(
    1,
    ...stats.scoreDistribution.map((bucket) => bucket.count),
  );

  const typeSegments: {
    key: MediaType;
    label: string;
    barClass: string;
    dotClass: string;
  }[] = [
    {
      key: 'movie',
      label: t.common.formats.movies,
      barClass: 'bg-format-movie',
      dotClass: 'bg-format-movie',
    },
    {
      key: 'tv',
      label: t.common.formats.tvPlural,
      barClass: 'bg-format-tv',
      dotClass: 'bg-format-tv',
    },
    {
      key: 'anime',
      label: t.common.formats.anime,
      barClass: 'bg-format-anime',
      dotClass: 'bg-format-anime',
    },
  ];

  const statusSegments: {
    key: EntryStatus;
    label: string;
    barClass: string;
    dotClass: string;
  }[] = [
    {
      key: 'watching',
      label: t.common.statuses.watching,
      barClass: 'bg-status-watching',
      dotClass: 'bg-status-watching',
    },
    {
      key: 'completed',
      label: t.common.statuses.completedPlural,
      barClass: 'bg-status-completed',
      dotClass: 'bg-status-completed',
    },
    {
      key: 'planned',
      label: t.common.statuses.plannedPlural,
      barClass: 'bg-status-planned',
      dotClass: 'bg-status-planned',
    },
    {
      key: 'dropped',
      label: t.common.statuses.droppedPlural,
      barClass: 'bg-status-dropped',
      dotClass: 'bg-status-dropped',
    },
  ];

  return (
    <section
      aria-label={t.publicProfile.stats.sectionAria}
      className="space-y-4"
    >
      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-accent/70" />
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            {t.publicProfile.stats.totalTitles}
          </p>
          <p className="mt-2.5 font-mono text-3xl font-extrabold tabular-nums text-ink sm:text-4xl">
            {stats.totalEntries.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {t.publicProfile.stats.inUnifiedLibrary}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-status-completed/70" />
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            {t.publicProfile.stats.completed}
          </p>
          <p className="mt-2.5 font-mono text-3xl font-extrabold tabular-nums text-status-completed sm:text-4xl">
            {stats.byStatus.completed.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-secondary">
            {computePercentage(stats.byStatus.completed, stats.totalEntries)}%{' '}
            {t.publicProfile.stats.ofTotal}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-format-tv/70" />
          <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            {t.publicProfile.stats.episodesWatched}
          </p>
          <p className="mt-2.5 font-mono text-3xl font-extrabold tabular-nums text-ink sm:text-4xl">
            {stats.totalEpisodesWatched.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {t.publicProfile.stats.accumulatedProgress}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-gold/35 bg-gold-soft p-5 shadow-xs">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gold" />
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
            {t.publicProfile.stats.averageScore}
          </p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <p className="font-mono text-3xl font-extrabold tabular-nums text-gold sm:text-4xl">
              {stats.averageScore !== null
                ? `★ ${stats.averageScore.toFixed(2)}`
                : '—'}
            </p>
            {stats.averageScore !== null ? (
              <span className="font-mono text-xs font-semibold text-ink-secondary">
                / 10
              </span>
            ) : null}
          </div>
          <p className="mt-1 font-mono text-xs tabular-nums text-ink-secondary">
            {stats.ratedCount.toLocaleString(intlLocale)}{' '}
            {stats.ratedCount === 1
              ? t.publicProfile.stats.ratedSingular
              : t.publicProfile.stats.ratedPlural}
          </p>
        </div>
      </div>

      {/* Format / Status Distribution & Score Histogram */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-6 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold tracking-tight text-ink">
                {t.publicProfile.stats.byFormatTitle}
              </h2>
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                {stats.totalEntries} {t.publicProfile.stats.titlesCountLabel}
              </span>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              {stats.totalEntries > 0
                ? typeSegments.map((segment) => {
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
                : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs">
              {typeSegments.map((segment) => {
                const count = stats.byType[segment.key];
                const pct = computePercentage(count, stats.totalEntries);
                return (
                  <div key={segment.key} className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${segment.dotClass}`}
                    />
                    <span className="font-medium text-ink">{segment.label}</span>
                    <span className="font-mono tabular-nums text-ink-secondary">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-line pt-5">
            <h2 className="font-display text-sm font-bold tracking-tight text-ink">
              {t.publicProfile.stats.byStatusTitle}
            </h2>

            <div className="flex h-2 w-full overflow-hidden rounded-full bg-subtle">
              {stats.totalEntries > 0
                ? statusSegments.map((segment) => {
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
                : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
              {statusSegments.map((segment) => (
                <div
                  key={segment.key}
                  className="flex items-center justify-between rounded-xl border border-line bg-elevated/55 px-3 py-2.5 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${segment.dotClass}`}
                    />
                    <span className="truncate">{segment.label}</span>
                  </span>
                  <span className="font-mono font-bold tabular-nums text-ink">
                    {stats.byStatus[segment.key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-xs sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold tracking-tight text-ink">
              {t.publicProfile.stats.scoreDistTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              {stats.ratedCount} {t.publicProfile.stats.ratingsCountLabel}
            </span>
          </div>

          <div
            role="img"
            aria-label={t.publicProfile.stats.histogramAria}
            className="mt-6 grid h-40 grid-cols-10 items-end gap-1.5 pt-4"
          >
            {stats.scoreDistribution.map((bucket) => {
              const heightPercent =
                bucket.count > 0
                  ? Math.max(
                      12,
                      Math.round((bucket.count / maxScoreCount) * 100),
                    )
                  : 5;

              const barToneClass =
                bucket.count <= 0
                  ? 'bg-subtle'
                  : bucket.score >= 8
                    ? 'bg-accent group-hover:bg-accent-bright'
                    : bucket.score >= 5
                      ? 'bg-gold'
                      : 'bg-slate';

              return (
                <div
                  key={bucket.score}
                  title={`${t.publicProfile.stats.scoreTooltipLabel} ${bucket.score}/10: ${bucket.count} ${
                    bucket.count === 1
                      ? t.publicProfile.stats.titleSingular
                      : t.publicProfile.stats.titlePlural
                  }`}
                  className="group flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span
                    className={`font-mono text-[10px] font-semibold tabular-nums transition ${
                      bucket.count > 0
                        ? 'text-ink-secondary group-hover:text-ink'
                        : 'text-ink-muted/40'
                    }`}
                  >
                    {bucket.count}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[24px] rounded-t-md transition-all ${barToneClass}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-ink-secondary">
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
