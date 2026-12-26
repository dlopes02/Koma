'use client';

import { motion } from 'framer-motion';
import { useI18n } from '@/components/providers/preferences-provider';
import { CINEMA_EASE } from '@/components/shared/motion-primitives';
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
  const highestBucketCount = Math.max(
    0,
    ...stats.scoreDistribution.map((bucket) => bucket.count),
  );
  const maxScoreCount = Math.max(1, highestBucketCount);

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
      className="velvet-surface min-w-0 overflow-hidden rounded-3xl"
    >
      {/* Top Strip: 4 Editorial Key Metrics (2x2 mobile, 4 cols desktop) */}
      <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] border-b border-line lg:grid-cols-[repeat(4,minmax(0,1fr))]">
        <div className="min-w-0 border-b border-r border-line p-4 sm:p-6 lg:border-b-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted sm:text-[11px]">
            {t.publicProfile.stats.totalTitles}
          </p>
          <p className="mt-2 truncate font-display text-3xl font-extrabold tracking-tight tabular-nums text-ink sm:text-4xl">
            {stats.totalEntries.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 truncate text-[11px] text-ink-secondary sm:text-xs">
            {t.publicProfile.stats.inUnifiedLibrary}
          </p>
        </div>

        <div className="min-w-0 border-b border-line p-4 sm:p-6 lg:border-b-0 lg:border-r">
          <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted sm:text-[11px]">
            {t.publicProfile.stats.completed}
          </p>
          <p className="mt-2 truncate font-display text-3xl font-extrabold tracking-tight tabular-nums text-status-completed sm:text-4xl">
            {stats.byStatus.completed.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 truncate font-mono text-[11px] tabular-nums text-ink-secondary sm:text-xs">
            {computePercentage(stats.byStatus.completed, stats.totalEntries)}%{' '}
            {t.publicProfile.stats.ofTotal}
          </p>
        </div>

        <div className="min-w-0 border-r border-line p-4 sm:p-6">
          <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-ink-muted sm:text-[11px]">
            {t.publicProfile.stats.episodesWatched}
          </p>
          <p className="mt-2 truncate font-display text-3xl font-extrabold tracking-tight tabular-nums text-ink sm:text-4xl">
            {stats.totalEpisodesWatched.toLocaleString(intlLocale)}
          </p>
          <p className="mt-1 truncate text-[11px] text-ink-secondary sm:text-xs">
            {t.publicProfile.stats.accumulatedProgress}
          </p>
        </div>

        <div className="min-w-0 bg-gold-soft/45 p-4 sm:p-6">
          <p className="truncate text-[10px] font-semibold uppercase tracking-widest text-gold sm:text-[11px]">
            {t.publicProfile.stats.averageScore}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
            <p className="font-display text-3xl font-extrabold tracking-tight tabular-nums text-gold sm:text-4xl">
              {stats.averageScore !== null
                ? `★ ${stats.averageScore.toFixed(1)}`
                : '—'}
            </p>
            {stats.averageScore !== null ? (
              <span className="font-mono text-xs font-semibold text-ink-secondary">
                / 10
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate font-mono text-[11px] tabular-nums text-ink-secondary sm:text-xs">
            {stats.ratedCount.toLocaleString(intlLocale)}{' '}
            {stats.ratedCount === 1
              ? t.publicProfile.stats.ratedSingular
              : t.publicProfile.stats.ratedPlural}
          </p>
        </div>
      </div>

      {/* Bottom Split: Format + Status Breakdown & Animated Score Histogram */}
      <div className="grid min-w-0 divide-y divide-line lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="min-w-0 space-y-6 p-4 sm:p-6 lg:col-span-7">
          {/* Proportional Segmented Format Bar */}
          <div className="min-w-0 space-y-3">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <h2 className="truncate font-display text-sm font-bold tracking-tight text-ink">
                {t.publicProfile.stats.byFormatTitle}
              </h2>
              <span className="shrink-0 font-mono text-xs tabular-nums whitespace-nowrap text-ink-muted">
                {stats.totalEntries}{' '}
                {stats.totalEntries === 1
                  ? t.publicProfile.stats.titlesCountSingular
                  : t.publicProfile.stats.titlesCountLabel}
              </span>
            </div>

            <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
              {stats.totalEntries > 0
                ? typeSegments.map((segment, index) => {
                    const count = stats.byType[segment.key];
                    if (count <= 0) {
                      return null;
                    }
                    const widthPct = (count / stats.totalEntries) * 100;
                    return (
                      <motion.div
                        key={segment.key}
                        title={`${segment.label}: ${count} (${computePercentage(count, stats.totalEntries)}%)`}
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.65,
                          delay: index * 0.08,
                          ease: CINEMA_EASE,
                        }}
                        style={{ width: `${widthPct}%` }}
                        className={`${segment.barClass} h-full origin-left`}
                      />
                    );
                  })
                : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs">
              {typeSegments.map((segment) => {
                const count = stats.byType[segment.key];
                const pct = computePercentage(count, stats.totalEntries);
                return (
                  <div key={segment.key} className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${segment.dotClass}`}
                    />
                    <span className="font-medium text-ink">
                      {segment.label}
                    </span>
                    <span className="font-mono tabular-nums text-ink-secondary">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Animated Status Bars */}
          <div className="space-y-3 border-t border-line pt-5">
            <h2 className="font-display text-sm font-bold tracking-tight text-ink">
              {t.publicProfile.stats.byStatusTitle}
            </h2>

            <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:grid-cols-[repeat(4,minmax(0,1fr))]">
              {statusSegments.map((segment, index) => {
                const count = stats.byStatus[segment.key];
                const pct = computePercentage(count, stats.totalEntries);
                return (
                  <div
                    key={segment.key}
                    className="min-w-0 space-y-2 rounded-2xl border border-line bg-elevated/70 p-3 dark:bg-elevated/45"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-1.5 text-xs">
                      <span className="flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${segment.dotClass}`}
                        />
                        <span className="truncate">{segment.label}</span>
                      </span>
                      <span className="shrink-0 font-mono font-bold tabular-nums text-ink">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.6,
                          delay: index * 0.06,
                          ease: CINEMA_EASE,
                        }}
                        style={{ width: `${pct}%` }}
                        className={`h-full origin-left rounded-full ${segment.barClass}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Animated 1–10 Score Histogram */}
        <div className="flex min-w-0 flex-col justify-between p-4 sm:p-6 lg:col-span-5">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h2 className="truncate font-display text-sm font-bold tracking-tight text-ink">
              {t.publicProfile.stats.scoreDistTitle}
            </h2>
            <span className="shrink-0 font-mono text-xs tabular-nums whitespace-nowrap text-ink-muted">
              {stats.ratedCount}{' '}
              {stats.ratedCount === 1
                ? t.publicProfile.stats.ratingsCountSingular
                : t.publicProfile.stats.ratingsCountLabel}
            </span>
          </div>

          <div
            role="img"
            aria-label={t.publicProfile.stats.histogramAria}
            className="mt-6 grid h-44 min-w-0 grid-cols-[repeat(10,minmax(0,1fr))] items-end gap-1 pt-4 sm:gap-2"
          >
            {stats.scoreDistribution.map((bucket, index) => {
              const isPeak =
                highestBucketCount > 0 && bucket.count === highestBucketCount;
              const heightPercent =
                bucket.count > 0
                  ? Math.max(
                      14,
                      Math.round((bucket.count / maxScoreCount) * 100),
                    )
                  : 5;

              const barToneClass =
                bucket.count <= 0
                  ? 'bg-subtle dark:bg-subtle/80'
                  : isPeak
                    ? 'bg-gradient-to-t from-[#912F40] via-[#DF5B72] to-[#EAB34B] shadow-[0_0_16px_-2px_rgba(234,179,75,0.55)]'
                    : bucket.score >= 8
                      ? 'bg-gradient-to-t from-[#912F40] to-[#DF5B72]'
                      : bucket.score >= 5
                        ? 'bg-gradient-to-t from-[#B57C14]/80 to-[#EAB34B]/90'
                        : 'bg-slate/75';

              return (
                <div
                  key={bucket.score}
                  title={`${t.publicProfile.stats.scoreTooltipLabel} ${bucket.score}/10: ${bucket.count} ${
                    bucket.count === 1
                      ? t.publicProfile.stats.titleSingular
                      : t.publicProfile.stats.titlePlural
                  }`}
                  className="group flex h-full min-w-0 flex-col items-center justify-end gap-1.5"
                >
                  <span
                    className={`font-mono text-[10px] font-semibold tabular-nums transition ${
                      isPeak
                        ? 'font-bold text-gold'
                        : bucket.count > 0
                          ? 'text-ink-secondary group-hover:text-ink'
                          : 'text-ink-muted dark:text-ink-muted/40'
                    }`}
                  >
                    {bucket.count}
                  </span>

                  <div className="flex h-28 w-full items-end justify-center">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{
                        duration: 0.65,
                        delay: index * 0.035,
                        ease: CINEMA_EASE,
                      }}
                      className={`w-full max-w-[18px] origin-bottom rounded-t-full ${barToneClass}`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>

                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isPeak
                        ? 'font-extrabold text-gold'
                        : 'font-semibold text-ink-secondary'
                    }`}
                  >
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
