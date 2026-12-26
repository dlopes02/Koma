import { describe, expect, it } from 'vitest';
import type { TvSeasonDTO } from '@/types/media';
import {
  buildSeasonRanges,
  resolveSeasonPosition,
  toCumulativeProgress,
} from '../tv-seasons';

const MENTALIST_SEASONS: TvSeasonDTO[] = [
  { seasonNumber: 1, name: 'Season 1', episodeCount: 23, airYear: 2008 },
  { seasonNumber: 2, name: 'Season 2', episodeCount: 23, airYear: 2009 },
  { seasonNumber: 3, name: 'Season 3', episodeCount: 24, airYear: 2010 },
  { seasonNumber: 4, name: 'Season 4', episodeCount: 24, airYear: 2011 },
  { seasonNumber: 5, name: 'Season 5', episodeCount: 22, airYear: 2012 },
  { seasonNumber: 6, name: 'Season 6', episodeCount: 22, airYear: 2013 },
  { seasonNumber: 7, name: 'Season 7', episodeCount: 13, airYear: 2014 },
];

describe('tv-seasons pure helpers', () => {
  describe('buildSeasonRanges', () => {
    it('sorts seasons ascending, excludes specials (<= 0) and zero/negative episode counts, and computes cumulative ranges', () => {
      const messy: TvSeasonDTO[] = [
        { seasonNumber: 2, name: 'Season 2', episodeCount: 23, airYear: 2009 },
        { seasonNumber: 0, name: 'Specials', episodeCount: 5, airYear: 2008 },
        { seasonNumber: -1, name: 'Invalid', episodeCount: 4, airYear: null },
        { seasonNumber: 3, name: 'Season 3', episodeCount: 0, airYear: 2010 },
        { seasonNumber: 1, name: 'Season 1', episodeCount: 23, airYear: 2008 },
        { seasonNumber: 4, name: 'Season 4', episodeCount: 10, airYear: 2011 },
      ];

      expect(buildSeasonRanges(messy)).toEqual([
        {
          seasonNumber: 1,
          name: 'Season 1',
          episodeCount: 23,
          airYear: 2008,
          startCumulative: 1,
          endCumulative: 23,
        },
        {
          seasonNumber: 2,
          name: 'Season 2',
          episodeCount: 23,
          airYear: 2009,
          startCumulative: 24,
          endCumulative: 46,
        },
        {
          seasonNumber: 4,
          name: 'Season 4',
          episodeCount: 10,
          airYear: 2011,
          startCumulative: 47,
          endCumulative: 56,
        },
      ]);
    });

    it('returns an empty array when no valid seasons exist', () => {
      expect(
        buildSeasonRanges([
          { seasonNumber: 0, name: 'Specials', episodeCount: 3, airYear: null },
        ]),
      ).toEqual([]);
    });
  });

  describe('resolveSeasonPosition', () => {
    it('returns null when seasons list is empty', () => {
      expect(resolveSeasonPosition(10, [])).toBeNull();
    });

    it('maps progress 0 (or negative) to Season 1, Episode 0', () => {
      const position = resolveSeasonPosition(0, MENTALIST_SEASONS);
      expect(position).not.toBeNull();
      expect(position?.seasonNumber).toBe(1);
      expect(position?.episodeInSeason).toBe(0);
      expect(position?.seasonEpisodeCount).toBe(23);
      expect(position?.isCompletedAll).toBe(false);
      expect(position?.seasonProgressList[0]).toMatchObject({
        seasonNumber: 1,
        watchedInSeason: 0,
        isCompleted: false,
        isCurrent: true,
      });

      expect(resolveSeasonPosition(-5, MENTALIST_SEASONS)?.episodeInSeason).toBe(
        0,
      );
    });

    it('maps middle of Season 1 accurately', () => {
      const position = resolveSeasonPosition(12, MENTALIST_SEASONS);
      expect(position).toMatchObject({
        seasonNumber: 1,
        episodeInSeason: 12,
        seasonEpisodeCount: 23,
        isCompletedAll: false,
      });
      expect(position?.seasonProgressList[0]).toMatchObject({
        watchedInSeason: 12,
        isCompleted: false,
        isCurrent: true,
      });
      expect(position?.seasonProgressList[1]).toMatchObject({
        watchedInSeason: 0,
        isCompleted: false,
        isCurrent: false,
      });
    });

    it('handles exact boundary transition between Season 1 (ep 23) and Season 2 (ep 24)', () => {
      const endOfS1 = resolveSeasonPosition(23, MENTALIST_SEASONS);
      expect(endOfS1).toMatchObject({
        seasonNumber: 1,
        episodeInSeason: 23,
        seasonEpisodeCount: 23,
        isCompletedAll: false,
      });
      expect(endOfS1?.seasonProgressList[0]).toMatchObject({
        watchedInSeason: 23,
        isCompleted: true,
        isCurrent: true,
      });
      expect(endOfS1?.seasonProgressList[1]).toMatchObject({
        watchedInSeason: 0,
        isCompleted: false,
        isCurrent: false,
      });

      const startOfS2 = resolveSeasonPosition(24, MENTALIST_SEASONS);
      expect(startOfS2).toMatchObject({
        seasonNumber: 2,
        episodeInSeason: 1,
        seasonEpisodeCount: 23,
        isCompletedAll: false,
      });
      expect(startOfS2?.seasonProgressList[0]).toMatchObject({
        watchedInSeason: 23,
        isCompleted: true,
        isCurrent: false,
      });
      expect(startOfS2?.seasonProgressList[1]).toMatchObject({
        watchedInSeason: 1,
        isCompleted: false,
        isCurrent: true,
      });
    });

    it('maps The Mentalist episode 38 to Season 2, Episode 15', () => {
      const position = resolveSeasonPosition(38, MENTALIST_SEASONS);
      expect(position).toMatchObject({
        seasonNumber: 2,
        episodeInSeason: 15,
        seasonEpisodeCount: 23,
        isCompletedAll: false,
      });
      expect(position?.seasonProgressList[0]).toMatchObject({
        watchedInSeason: 23,
        isCompleted: true,
        endCumulative: 23,
      });
      expect(position?.seasonProgressList[1]).toMatchObject({
        watchedInSeason: 15,
        isCompleted: false,
        isCurrent: true,
        endCumulative: 46,
      });
      expect(position?.seasonProgressList[2]).toMatchObject({
        watchedInSeason: 0,
        isCompleted: false,
        isCurrent: false,
      });
    });

    it('maps exact total (151) and overflow progress (> 151) to the last episode of the last season with isCompletedAll=true', () => {
      const exactDone = resolveSeasonPosition(151, MENTALIST_SEASONS);
      expect(exactDone).toMatchObject({
        seasonNumber: 7,
        episodeInSeason: 13,
        seasonEpisodeCount: 13,
        isCompletedAll: true,
      });
      expect(
        exactDone?.seasonProgressList.every((item) => item.isCompleted),
      ).toBe(true);

      const overflowDone = resolveSeasonPosition(200, MENTALIST_SEASONS);
      expect(overflowDone).toMatchObject({
        seasonNumber: 7,
        episodeInSeason: 13,
        seasonEpisodeCount: 13,
        isCompletedAll: true,
      });
    });
  });

  describe('toCumulativeProgress', () => {
    it('converts (seasonNumber, episodeInSeason) to exact cumulative progress', () => {
      expect(toCumulativeProgress(1, 0, MENTALIST_SEASONS, 151)).toBe(0);
      expect(toCumulativeProgress(1, 23, MENTALIST_SEASONS, 151)).toBe(23);
      expect(toCumulativeProgress(2, 15, MENTALIST_SEASONS, 151)).toBe(38);
      expect(toCumulativeProgress(7, 13, MENTALIST_SEASONS, 151)).toBe(151);
      expect(toCumulativeProgress(7, 13, MENTALIST_SEASONS, null)).toBe(151);
    });

    it('clamps episodeInSeason to [0, season.episodeCount] and final progress to maxTotalEpisodes', () => {
      expect(toCumulativeProgress(2, -4, MENTALIST_SEASONS, 151)).toBe(23);
      expect(toCumulativeProgress(2, 99, MENTALIST_SEASONS, 151)).toBe(46);
      // Clamped when backend totalEpisodes is lower than sum of TMDB seasons
      expect(toCumulativeProgress(7, 13, MENTALIST_SEASONS, 140)).toBe(140);
      expect(toCumulativeProgress(99, 5, MENTALIST_SEASONS, 151)).toBe(0);
    });
  });
});
