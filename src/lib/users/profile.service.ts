import { and, asc, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { mediaItems, userEntries, users } from '@/db/schema';
import {
  listUserEntries,
  serializeUserEntry,
  type EntryWithMediaRow,
} from '@/lib/entries/entries.service';
import type { ListEntriesQueryInput } from '@/lib/validation/entries';
import type {
  EntryStatus,
  MediaType,
  PublicProfileResponse,
  PublicUserProfileDTO,
  ScoreDistributionItem,
  UserEntryDTO,
  UserProfileStatsDTO,
} from '@/types/media';

export class UserNotFoundError extends Error {
  constructor(message = 'Perfil de utilizador não encontrado.') {
    super(message);
    this.name = 'UserNotFoundError';
  }
}

interface GlobalTotalsRow {
  totalEntries: number;
  totalEpisodesWatched: number;
  ratedCount: number;
  scoreSum?: number;
  averageScore: string | number | null;
}

interface StatusCountRow {
  status: EntryStatus;
  count: number;
}

interface TypeCountRow {
  type: MediaType;
  count: number;
}

interface ScoreCountRow {
  score: number | null;
  count: number;
}

const ALL_STATUSES: readonly EntryStatus[] = [
  'watching',
  'completed',
  'planned',
  'dropped',
];

const ALL_MEDIA_TYPES: readonly MediaType[] = ['movie', 'tv', 'anime'];

const SCORE_BUCKETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function normalizeAverageScore(
  rawAverage: string | number | null | undefined,
  ratedCount: number,
): number | null {
  if (ratedCount <= 0 || rawAverage === null || rawAverage === undefined) {
    return null;
  }

  const parsed =
    typeof rawAverage === 'number' ? rawAverage : Number(rawAverage);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.round(parsed * 100) / 100;
}

export function buildUserProfileStatsDTO(params: {
  totalsRow?: GlobalTotalsRow;
  statusRows: readonly StatusCountRow[];
  typeRows: readonly TypeCountRow[];
  scoreRows: readonly ScoreCountRow[];
}): UserProfileStatsDTO {
  const totalEntries = Number(params.totalsRow?.totalEntries ?? 0);
  const totalEpisodesWatched = Number(
    params.totalsRow?.totalEpisodesWatched ?? 0,
  );
  const ratedCount = Number(params.totalsRow?.ratedCount ?? 0);
  const scoreSum = Number(params.totalsRow?.scoreSum ?? 0);
  const averageScore = normalizeAverageScore(
    params.totalsRow?.averageScore,
    ratedCount,
  );

  const byStatus: Record<EntryStatus, number> = {
    watching: 0,
    completed: 0,
    planned: 0,
    dropped: 0,
  };

  for (const row of params.statusRows) {
    if (ALL_STATUSES.includes(row.status)) {
      byStatus[row.status] = Number(row.count);
    }
  }

  const byType: Record<MediaType, number> = {
    movie: 0,
    tv: 0,
    anime: 0,
  };

  for (const row of params.typeRows) {
    if (ALL_MEDIA_TYPES.includes(row.type)) {
      byType[row.type] = Number(row.count);
    }
  }

  const scoreMap = new Map<number, number>();
  for (const row of params.scoreRows) {
    if (row.score !== null && row.score >= 1 && row.score <= 10) {
      scoreMap.set(Number(row.score), Number(row.count));
    }
  }

  const scoreDistribution: ScoreDistributionItem[] = SCORE_BUCKETS.map(
    (score) => ({
      score,
      count: scoreMap.get(score) ?? 0,
    }),
  );

  return {
    totalEntries,
    totalEpisodesWatched,
    averageScore,
    ratedCount,
    scoreSum,
    byStatus,
    byType,
    scoreDistribution,
  };
}

export async function findPublicUserByUsername(
  username: string,
): Promise<PublicUserProfileDTO | null> {
  const normalizedUsername = username.trim();
  if (!normalizedUsername) {
    return null;
  }

  const [record] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      avatarUrl: users.avatarUrl,
      bio: users.bio,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(sql`lower(${users.username}) = lower(${normalizedUsername})`)
    .limit(1);

  if (!record) {
    return null;
  }

  return {
    id: record.id,
    name: record.name,
    username: record.username,
    avatarUrl: record.avatarUrl,
    bio: record.bio,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function getUserProfileStats(
  userId: string,
): Promise<UserProfileStatsDTO> {
  const [totalsRows, statusRows, typeRows, scoreRows] = await Promise.all([
    db
      .select({
        totalEntries: sql<number>`COUNT(*)::int`,
        totalEpisodesWatched: sql<number>`COALESCE(SUM(${userEntries.progress}), 0)::int`,
        ratedCount: sql<number>`COUNT(${userEntries.score})::int`,
        scoreSum: sql<number>`COALESCE(SUM(${userEntries.score}), 0)::int`,
        averageScore: sql<string | null>`ROUND(AVG(${userEntries.score})::numeric, 2)`,
      })
      .from(userEntries)
      .where(eq(userEntries.userId, userId)),

    db
      .select({
        status: userEntries.status,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(userEntries)
      .where(eq(userEntries.userId, userId))
      .groupBy(userEntries.status),

    db
      .select({
        type: mediaItems.type,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(userEntries)
      .innerJoin(mediaItems, eq(userEntries.mediaItemId, mediaItems.id))
      .where(eq(userEntries.userId, userId))
      .groupBy(mediaItems.type),

    db
      .select({
        score: userEntries.score,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(userEntries)
      .where(
        and(eq(userEntries.userId, userId), isNotNull(userEntries.score)),
      )
      .groupBy(userEntries.score)
      .orderBy(asc(userEntries.score)),
  ]);

  return buildUserProfileStatsDTO({
    totalsRow: totalsRows[0],
    statusRows,
    typeRows,
    scoreRows,
  });
}

export async function getUserProfileHighlights(
  userId: string,
  limit = 4,
): Promise<UserEntryDTO[]> {
  const rows: EntryWithMediaRow[] = await db
    .select({
      entry: {
        id: userEntries.id,
        status: userEntries.status,
        progress: userEntries.progress,
        score: userEntries.score,
        review: userEntries.review,
        updatedAt: userEntries.updatedAt,
      },
      media: {
        id: mediaItems.id,
        externalId: mediaItems.externalId,
        source: mediaItems.source,
        type: mediaItems.type,
        title: mediaItems.title,
        posterUrl: mediaItems.posterUrl,
        releaseYear: mediaItems.releaseYear,
        totalEpisodes: mediaItems.totalEpisodes,
      },
    })
    .from(userEntries)
    .innerJoin(mediaItems, eq(userEntries.mediaItemId, mediaItems.id))
    .where(and(eq(userEntries.userId, userId), gte(userEntries.score, 8)))
    .orderBy(
      desc(userEntries.score),
      desc(userEntries.updatedAt),
      desc(userEntries.id),
    )
    .limit(limit);

  return rows.map(serializeUserEntry);
}

export async function getPublicUserProfile(
  username: string,
  query: ListEntriesQueryInput,
): Promise<PublicProfileResponse> {
  const profile = await findPublicUserByUsername(username);
  if (!profile) {
    throw new UserNotFoundError();
  }

  const [stats, highlights, entries] = await Promise.all([
    getUserProfileStats(profile.id),
    getUserProfileHighlights(profile.id, 4),
    listUserEntries(profile.id, query),
  ]);

  return {
    profile,
    stats,
    highlights,
    entries,
  };
}
