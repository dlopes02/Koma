import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from '@/db';
import {
  mediaItems,
  userEntries,
  type MediaItemRecord,
  type UserEntryRecord,
} from '@/db/schema';
import { TmdbAdapter } from '@/lib/adapters/tmdb.adapter';
import type {
  CreateEntryInput,
  ListEntriesQueryInput,
  UpdateEntryInput,
} from '@/lib/validation/entries';
import type { EntryStatus, UserEntryDTO } from '@/types/media';

export class EntryValidationError extends Error {
  readonly details?: Record<string, string[]>;

  constructor(message: string, details?: Record<string, string[]>) {
    super(message);
    this.name = 'EntryValidationError';
    this.details = details;
  }
}

export class EntryConflictError extends Error {
  constructor(message = 'Esta obra já existe na tua biblioteca.') {
    super(message);
    this.name = 'EntryConflictError';
  }
}

export class EntryNotFoundError extends Error {
  constructor(message = 'Entrada não encontrada.') {
    super(message);
    this.name = 'EntryNotFoundError';
  }
}

export interface ListEntriesResult {
  items: UserEntryDTO[];
  nextCursor: string | null;
}

export interface EntryWithMediaRow {
  entry: Pick<
    UserEntryRecord,
    'id' | 'status' | 'progress' | 'score' | 'review' | 'updatedAt'
  >;
  media: Pick<
    MediaItemRecord,
    | 'id'
    | 'externalId'
    | 'source'
    | 'type'
    | 'title'
    | 'posterUrl'
    | 'releaseYear'
    | 'totalEpisodes'
  >;
}

export function serializeUserEntry(row: EntryWithMediaRow): UserEntryDTO {
  return {
    id: row.entry.id,
    status: row.entry.status,
    progress: row.entry.progress,
    score: row.entry.score,
    review: row.entry.review,
    updatedAt: row.entry.updatedAt.toISOString(),
    media: {
      id: row.media.id,
      externalId: row.media.externalId,
      source: row.media.source,
      type: row.media.type,
      title: row.media.title,
      posterUrl: row.media.posterUrl,
      releaseYear: row.media.releaseYear,
      totalEpisodes: row.media.totalEpisodes,
    },
  };
}

export function isPgUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current !== null && current !== undefined; depth++) {
    if (typeof current === 'object') {
      if ('code' in current && current.code === '23505') {
        return true;
      }
      if ('cause' in current) {
        current = current.cause;
        continue;
      }
    }
    break;
  }

  return false;
}

export function resolveCreateProgress(
  status: EntryStatus,
  progress: number,
  totalEpisodes: number | null,
): number {
  let effectiveProgress = progress;

  if (status === 'completed' && effectiveProgress === 0 && totalEpisodes !== null) {
    effectiveProgress = totalEpisodes;
  }

  if (totalEpisodes !== null && effectiveProgress > totalEpisodes) {
    throw new EntryValidationError(
      'O progresso não pode exceder o total de episódios da obra.',
      {
        progress: [`O progresso máximo para esta obra é ${totalEpisodes}.`],
      },
    );
  }

  return effectiveProgress;
}

export function resolveEntryUpdate(
  existing: Pick<UserEntryRecord, 'status' | 'progress' | 'score' | 'review'>,
  totalEpisodes: number | null,
  input: UpdateEntryInput,
): {
  status: EntryStatus;
  progress: number;
  score: number | null;
  review: string | null;
} {
  let nextStatus: EntryStatus = input.status ?? existing.status;
  let nextProgress: number = input.progress ?? existing.progress;
  const nextScore: number | null =
    input.score !== undefined ? input.score : existing.score;
  const nextReview: string | null =
    input.review !== undefined ? input.review : existing.review;

  if (
    input.status === 'completed' &&
    input.progress === undefined &&
    existing.progress === 0 &&
    totalEpisodes !== null
  ) {
    nextProgress = totalEpisodes;
  }

  if (totalEpisodes !== null && nextProgress > totalEpisodes) {
    throw new EntryValidationError(
      'O progresso não pode exceder o total de episódios da obra.',
      {
        progress: [`O progresso máximo para esta obra é ${totalEpisodes}.`],
      },
    );
  }

  if (
    input.progress !== undefined &&
    input.status === undefined &&
    totalEpisodes !== null &&
    nextProgress === totalEpisodes
  ) {
    nextStatus = 'completed';
  }

  return {
    status: nextStatus,
    progress: nextProgress,
    score: nextScore,
    review: nextReview,
  };
}

function buildCursorCondition(
  sort: ListEntriesQueryInput['sort'],
  order: ListEntriesQueryInput['order'],
  cursorRow: {
    id: string;
    updatedAt: Date;
    score: number | null;
    title: string;
  },
): SQL | undefined {
  const compareId =
    order === 'asc'
      ? gt(userEntries.id, cursorRow.id)
      : lt(userEntries.id, cursorRow.id);

  if (sort === 'updated_at') {
    const compareUpdatedAt =
      order === 'asc'
        ? gt(userEntries.updatedAt, cursorRow.updatedAt)
        : lt(userEntries.updatedAt, cursorRow.updatedAt);

    return or(
      compareUpdatedAt,
      and(eq(userEntries.updatedAt, cursorRow.updatedAt), compareId),
    );
  }

  if (sort === 'title') {
    const lowerTitleExpr = sql<string>`lower(${mediaItems.title})`;
    const cursorLowerTitle = cursorRow.title.toLowerCase();
    const compareTitle =
      order === 'asc'
        ? sql`${lowerTitleExpr} > ${cursorLowerTitle}`
        : sql`${lowerTitleExpr} < ${cursorLowerTitle}`;

    return or(
      compareTitle,
      and(sql`${lowerTitleExpr} = ${cursorLowerTitle}`, compareId),
    );
  }

  // sort === 'score' with NULLS LAST for both asc and desc
  if (cursorRow.score === null) {
    return and(isNull(userEntries.score), compareId);
  }

  const compareScore =
    order === 'asc'
      ? gt(userEntries.score, cursorRow.score)
      : lt(userEntries.score, cursorRow.score);

  return or(
    and(isNotNull(userEntries.score), compareScore),
    and(eq(userEntries.score, cursorRow.score), compareId),
    isNull(userEntries.score),
  );
}

function buildOrderBy(
  sort: ListEntriesQueryInput['sort'],
  order: ListEntriesQueryInput['order'],
): SQL[] {
  const idOrder =
    order === 'asc' ? asc(userEntries.id) : desc(userEntries.id);

  if (sort === 'updated_at') {
    return [
      order === 'asc'
        ? asc(userEntries.updatedAt)
        : desc(userEntries.updatedAt),
      idOrder,
    ];
  }

  if (sort === 'title') {
    return [
      order === 'asc'
        ? sql`lower(${mediaItems.title}) ASC`
        : sql`lower(${mediaItems.title}) DESC`,
      idOrder,
    ];
  }

  return [
    order === 'asc'
      ? sql`${userEntries.score} ASC NULLS LAST`
      : sql`${userEntries.score} DESC NULLS LAST`,
    idOrder,
  ];
}

export async function listUserEntries(
  userId: string,
  query: ListEntriesQueryInput,
): Promise<ListEntriesResult> {
  const conditions: SQL[] = [eq(userEntries.userId, userId)];

  if (query.status) {
    conditions.push(eq(userEntries.status, query.status));
  }

  if (query.type) {
    conditions.push(eq(mediaItems.type, query.type));
  }

  if (query.cursor) {
    const [cursorRow] = await db
      .select({
        id: userEntries.id,
        updatedAt: userEntries.updatedAt,
        score: userEntries.score,
        title: mediaItems.title,
      })
      .from(userEntries)
      .innerJoin(mediaItems, eq(userEntries.mediaItemId, mediaItems.id))
      .where(
        and(eq(userEntries.id, query.cursor), eq(userEntries.userId, userId)),
      )
      .limit(1);

    if (!cursorRow) {
      throw new EntryValidationError('Cursor de paginação inválido.', {
        cursor: ['O cursor fornecido não corresponde a nenhuma entrada.'],
      });
    }

    const cursorCondition = buildCursorCondition(
      query.sort,
      query.order,
      cursorRow,
    );
    if (cursorCondition) {
      conditions.push(cursorCondition);
    }
  }

  const rows = await db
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
    .where(and(...conditions))
    .orderBy(...buildOrderBy(query.sort, query.order))
    .limit(query.limit + 1);

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  return {
    items: pageRows.map(serializeUserEntry),
    nextCursor: hasMore && lastRow ? lastRow.entry.id : null,
  };
}

export async function createUserEntry(
  userId: string,
  input: CreateEntryInput,
  options?: {
    signal?: AbortSignal;
    tmdbAdapter?: Pick<TmdbAdapter, 'getTvTotalEpisodes'>;
  },
): Promise<UserEntryDTO> {
  let hydratedTotalEpisodes = input.media.totalEpisodes;

  if (
    input.media.source === 'tmdb' &&
    input.media.type === 'tv' &&
    hydratedTotalEpisodes === null
  ) {
    const adapter = options?.tmdbAdapter ?? new TmdbAdapter();
    hydratedTotalEpisodes = await adapter.getTvTotalEpisodes(
      input.media.externalId,
      options?.signal,
    );
  }

  try {
    return await db.transaction(async (tx) => {
      const [upsertedMedia] = await tx
        .insert(mediaItems)
        .values({
          externalId: input.media.externalId,
          source: input.media.source,
          type: input.media.type,
          title: input.media.title,
          posterUrl: input.media.posterUrl,
          releaseYear: input.media.releaseYear,
          totalEpisodes: hydratedTotalEpisodes,
        })
        .onConflictDoUpdate({
          target: [mediaItems.source, mediaItems.externalId, mediaItems.type],
          set: {
            title: input.media.title,
            posterUrl: input.media.posterUrl,
            releaseYear: input.media.releaseYear,
            totalEpisodes: sql`COALESCE(excluded.total_episodes, ${mediaItems.totalEpisodes})`,
            updatedAt: new Date(),
          },
        })
        .returning();

      if (!upsertedMedia) {
        throw new Error('Failed to upsert media_items record.');
      }

      const effectiveProgress = resolveCreateProgress(
        input.status,
        input.progress,
        upsertedMedia.totalEpisodes,
      );

      const [insertedEntry] = await tx
        .insert(userEntries)
        .values({
          userId,
          mediaItemId: upsertedMedia.id,
          status: input.status,
          progress: effectiveProgress,
          score: input.score,
          review: input.review,
        })
        .returning();

      if (!insertedEntry) {
        throw new Error('Failed to insert user_entries record.');
      }

      return serializeUserEntry({
        entry: insertedEntry,
        media: upsertedMedia,
      });
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new EntryConflictError('Esta obra já existe na tua biblioteca.');
    }
    throw error;
  }
}

export async function updateUserEntry(
  userId: string,
  entryId: string,
  input: UpdateEntryInput,
): Promise<UserEntryDTO> {
  const [existing] = await db
    .select({
      entry: userEntries,
      media: mediaItems,
    })
    .from(userEntries)
    .innerJoin(mediaItems, eq(userEntries.mediaItemId, mediaItems.id))
    .where(and(eq(userEntries.id, entryId), eq(userEntries.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new EntryNotFoundError();
  }

  const nextValues = resolveEntryUpdate(
    existing.entry,
    existing.media.totalEpisodes,
    input,
  );

  const [updatedEntry] = await db
    .update(userEntries)
    .set({
      status: nextValues.status,
      progress: nextValues.progress,
      score: nextValues.score,
      review: nextValues.review,
      updatedAt: new Date(),
    })
    .where(and(eq(userEntries.id, entryId), eq(userEntries.userId, userId)))
    .returning();

  if (!updatedEntry) {
    throw new EntryNotFoundError();
  }

  return serializeUserEntry({
    entry: updatedEntry,
    media: existing.media,
  });
}

export async function deleteUserEntry(
  userId: string,
  entryId: string,
): Promise<void> {
  const deleted = await db
    .delete(userEntries)
    .where(and(eq(userEntries.id, entryId), eq(userEntries.userId, userId)))
    .returning({ id: userEntries.id });

  if (deleted.length === 0) {
    throw new EntryNotFoundError();
  }
}
