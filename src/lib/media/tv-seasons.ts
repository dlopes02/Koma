import type { TvSeasonDTO } from '@/types/media';

export interface SeasonRange extends TvSeasonDTO {
  startCumulative: number;
  endCumulative: number;
}

export interface SeasonProgressItem extends SeasonRange {
  watchedInSeason: number;
  isCompleted: boolean;
  isCurrent: boolean;
}

export interface SeasonPosition {
  seasonNumber: number;
  episodeInSeason: number;
  seasonEpisodeCount: number;
  isCompletedAll: boolean;
  seasonProgressList: SeasonProgressItem[];
}

export function buildSeasonRanges(
  seasons: readonly TvSeasonDTO[],
): SeasonRange[] {
  const validSeasons = seasons
    .filter(
      (season) =>
        Number.isInteger(season.seasonNumber) &&
        season.seasonNumber > 0 &&
        Number.isInteger(season.episodeCount) &&
        season.episodeCount > 0,
    )
    .slice()
    .sort((a, b) => a.seasonNumber - b.seasonNumber);

  const ranges: SeasonRange[] = [];
  let cumulative = 0;

  for (const season of validSeasons) {
    const startCumulative = cumulative + 1;
    const endCumulative = cumulative + season.episodeCount;
    ranges.push({
      ...season,
      startCumulative,
      endCumulative,
    });
    cumulative = endCumulative;
  }

  return ranges;
}

export function resolveSeasonPosition(
  progress: number,
  seasons: readonly TvSeasonDTO[],
): SeasonPosition | null {
  const ranges = buildSeasonRanges(seasons);
  if (ranges.length === 0) {
    return null;
  }

  const safeProgress =
    Number.isFinite(progress) && progress > 0 ? Math.trunc(progress) : 0;

  const firstSeason = ranges[0];
  const lastSeason = ranges[ranges.length - 1];
  const totalMappedEpisodes = lastSeason.endCumulative;
  const isCompletedAll = safeProgress >= totalMappedEpisodes;

  let activeSeason: SeasonRange;
  let episodeInSeason: number;

  if (safeProgress <= 0) {
    activeSeason = firstSeason;
    episodeInSeason = 0;
  } else if (isCompletedAll) {
    activeSeason = lastSeason;
    episodeInSeason = lastSeason.episodeCount;
  } else {
    activeSeason =
      ranges.find((range) => safeProgress <= range.endCumulative) ?? lastSeason;
    episodeInSeason = safeProgress - (activeSeason.startCumulative - 1);
  }

  const seasonProgressList: SeasonProgressItem[] = ranges.map((range) => {
    const previousTotal = range.startCumulative - 1;
    const watchedInSeason = Math.max(
      0,
      Math.min(range.episodeCount, safeProgress - previousTotal),
    );

    return {
      ...range,
      watchedInSeason,
      isCompleted: watchedInSeason >= range.episodeCount,
      isCurrent: range.seasonNumber === activeSeason.seasonNumber,
    };
  });

  return {
    seasonNumber: activeSeason.seasonNumber,
    episodeInSeason,
    seasonEpisodeCount: activeSeason.episodeCount,
    isCompletedAll,
    seasonProgressList,
  };
}

export function toCumulativeProgress(
  seasonNumber: number,
  episodeInSeason: number,
  seasons: readonly TvSeasonDTO[],
  maxTotalEpisodes: number | null,
): number {
  const ranges = buildSeasonRanges(seasons);
  const target = ranges.find((range) => range.seasonNumber === seasonNumber);
  if (!target) {
    return 0;
  }

  const normalizedEpisode = Number.isFinite(episodeInSeason)
    ? Math.trunc(episodeInSeason)
    : 0;
  const clampedEpisode = Math.max(
    0,
    Math.min(target.episodeCount, normalizedEpisode),
  );
  const computed = target.startCumulative - 1 + clampedEpisode;

  if (maxTotalEpisodes !== null) {
    const safeMax = Math.max(0, Math.trunc(maxTotalEpisodes));
    return Math.min(computed, safeMax);
  }

  return computed;
}
