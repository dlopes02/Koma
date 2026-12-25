import { desc, eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { mediaItems, userEntries } from '@/db/schema';
import { formatZodError, jsonError } from '@/lib/api-response';
import { getSessionFromHeaders } from '@/lib/auth';
import {
  serializeUserEntry,
  type EntryWithMediaRow,
} from '@/lib/entries/entries.service';
import {
  checkRateLimit,
  RATE_LIMIT_PRESETS,
  rateLimitExceededResponse,
} from '@/lib/security/rate-limit';
import type { UserEntryDTO } from '@/types/media';

const exportFormatSchema = z.object({
  format: z.enum(['json', 'csv'], {
    error: 'O formato de exportação deve ser "json" ou "csv".',
  }),
});

const CSV_HEADERS = [
  'title',
  'type',
  'source',
  'external_id',
  'release_year',
  'status',
  'progress',
  'total_episodes',
  'score',
  'review',
  'updated_at',
] as const;

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

export function neutralizeCsvFormulaInjection(value: string): string {
  if (value.length === 0) {
    return value;
  }
  return FORMULA_INJECTION_PREFIX.test(value) ? `'${value}` : value;
}

export function encodeCsvCell(
  value: string | number | null | undefined,
  options?: { isText?: boolean },
): string {
  if (value === null || value === undefined) {
    return '';
  }

  const rawString = String(value);
  const safeString = options?.isText
    ? neutralizeCsvFormulaInjection(rawString)
    : rawString;

  if (/[",\r\n]/.test(safeString)) {
    return `"${safeString.replace(/"/g, '""')}"`;
  }

  return safeString;
}

export function serializeEntriesToCsv(entries: readonly UserEntryDTO[]): string {
  const headerLine = CSV_HEADERS.join(',');
  const lines = entries.map((entry) =>
    [
      encodeCsvCell(entry.media.title, { isText: true }),
      encodeCsvCell(entry.media.type, { isText: true }),
      encodeCsvCell(entry.media.source, { isText: true }),
      encodeCsvCell(entry.media.externalId, { isText: true }),
      encodeCsvCell(entry.media.releaseYear),
      encodeCsvCell(entry.status, { isText: true }),
      encodeCsvCell(entry.progress),
      encodeCsvCell(entry.media.totalEpisodes),
      encodeCsvCell(entry.score),
      encodeCsvCell(entry.review, { isText: true }),
      encodeCsvCell(entry.updatedAt, { isText: true }),
    ].join(','),
  );

  return `\uFEFF${[headerLine, ...lines].join('\r\n')}`;
}

export async function GET(request: NextRequest) {
  const session = await getSessionFromHeaders(request.headers);
  if (!session) {
    return jsonError(401, 'UNAUTHORIZED', 'Autenticação necessária.');
  }

  const rateLimit = checkRateLimit(
    `export:${session.user.id}`,
    RATE_LIMIT_PRESETS.export,
  );
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const rawFormat = request.nextUrl.searchParams.get('format');
  const parsedQuery = exportFormatSchema.safeParse({
    format: rawFormat === null ? 'json' : rawFormat,
  });

  if (!parsedQuery.success) {
    return jsonError(
      400,
      'VALIDATION_ERROR',
      'Formato de exportação inválido. Usa "json" ou "csv".',
      formatZodError(parsedQuery.error),
    );
  }

  try {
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
      .where(eq(userEntries.userId, session.user.id))
      .orderBy(desc(userEntries.updatedAt), desc(userEntries.id));

    const entries = rows.map(serializeUserEntry);
    const exportedAt = new Date().toISOString();
    const dateStamp = exportedAt.slice(0, 10);

    if (parsedQuery.data.format === 'csv') {
      const csvContent = serializeEntriesToCsv(entries);

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="koma-library-${dateStamp}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    const jsonPayload = JSON.stringify(
      {
        exportedAt,
        username: session.user.username,
        totalEntries: entries.length,
        entries,
      },
      null,
      2,
    );

    return new NextResponse(jsonPayload, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="koma-library-${dateStamp}.json"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error(
      '[GET /api/entries/export] Unexpected error:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Ocorreu um erro interno ao exportar a biblioteca.',
    );
  }
}
