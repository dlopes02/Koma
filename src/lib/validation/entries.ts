import { z } from 'zod';

const MEDIA_SOURCES = ['tmdb', 'anilist'] as const;
const MEDIA_TYPES = ['movie', 'tv', 'anime'] as const;
const ENTRY_STATUSES = ['watching', 'completed', 'planned', 'dropped'] as const;
const ENTRY_SORT_FIELDS = ['updated_at', 'score', 'title'] as const;
const ENTRY_SORT_ORDERS = ['asc', 'desc'] as const;

export const mediaSourceSchema = z.enum(MEDIA_SOURCES, {
  error: 'A fonte deve ser "tmdb" ou "anilist".',
});

export const mediaTypeSchema = z.enum(MEDIA_TYPES, {
  error: 'O tipo deve ser "movie", "tv" ou "anime".',
});

export const entryStatusSchema = z.enum(ENTRY_STATUSES, {
  error: 'O estado deve ser "watching", "completed", "planned" ou "dropped".',
});

const httpUrlSchema = z
  .string({
    error: 'O URL do poster deve ser uma string válida.',
  })
  .trim()
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    {
      error: 'O URL do poster deve ser um URL http:// ou https:// válido.',
    },
  );

const normalizedReviewSchema = z
  .string({
    error: 'A review deve ser uma string.',
  })
  .trim()
  .max(2000, 'A review não pode exceder 2000 caracteres.')
  .transform((value) => (value.length === 0 ? null : value));

export const mediaSnapshotSchema = z.object({
  externalId: z
    .string({
      error: 'O campo "externalId" é obrigatório.',
    })
    .trim()
    .min(1, 'O campo "externalId" não pode estar vazio.')
    .max(64, 'O campo "externalId" não pode exceder 64 caracteres.'),
  source: mediaSourceSchema,
  type: mediaTypeSchema,
  title: z
    .string({
      error: 'O campo "title" é obrigatório.',
    })
    .trim()
    .min(1, 'O campo "title" não pode estar vazio.')
    .max(300, 'O campo "title" não pode exceder 300 caracteres.'),
  posterUrl: httpUrlSchema.nullable().optional().default(null),
  releaseYear: z
    .number({
      error: 'O campo "releaseYear" deve ser um número inteiro.',
    })
    .int('O campo "releaseYear" deve ser um número inteiro.')
    .min(1888, 'O ano de lançamento deve ser igual ou superior a 1888.')
    .max(2100, 'O ano de lançamento deve ser igual ou inferior a 2100.')
    .nullable()
    .optional()
    .default(null),
  totalEpisodes: z
    .number({
      error: 'O campo "totalEpisodes" deve ser um número inteiro positivo.',
    })
    .int('O campo "totalEpisodes" deve ser um número inteiro.')
    .positive('O campo "totalEpisodes" deve ser positivo.')
    .nullable()
    .optional()
    .default(null),
});

export const createEntrySchema = z.object({
  media: mediaSnapshotSchema,
  status: entryStatusSchema.default('planned'),
  progress: z
    .number({
      error: 'O progresso deve ser um número inteiro igual ou superior a 0.',
    })
    .int('O progresso deve ser um número inteiro.')
    .min(0, 'O progresso não pode ser negativo.')
    .default(0),
  score: z
    .number({
      error: 'A classificação deve ser um número inteiro entre 1 e 10.',
    })
    .int('A classificação deve ser um número inteiro.')
    .min(1, 'A classificação mínima é 1.')
    .max(10, 'A classificação máxima é 10.')
    .nullable()
    .optional()
    .default(null),
  review: normalizedReviewSchema.nullable().optional().default(null),
});

export const updateEntrySchema = z
  .object({
    status: entryStatusSchema.optional(),
    progress: z
      .number({
        error: 'O progresso deve ser um número inteiro igual ou superior a 0.',
      })
      .int('O progresso deve ser um número inteiro.')
      .min(0, 'O progresso não pode ser negativo.')
      .optional(),
    score: z
      .number({
        error: 'A classificação deve ser um número inteiro entre 1 e 10.',
      })
      .int('A classificação deve ser um número inteiro.')
      .min(1, 'A classificação mínima é 1.')
      .max(10, 'A classificação máxima é 10.')
      .nullable()
      .optional(),
    review: normalizedReviewSchema.nullable().optional(),
  })
  .refine(
    (value) =>
      value.status !== undefined ||
      value.progress !== undefined ||
      value.score !== undefined ||
      value.review !== undefined,
    {
      error: 'Pelo menos um campo deve ser fornecido para atualização.',
    },
  );

const nullableToUndefined = (value: unknown): unknown =>
  value === null || value === undefined ? undefined : value;

const listEntriesLimitSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) {
      return undefined;
    }

    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return value;
      }

      if (/^[+-]?\d+$/.test(trimmed)) {
        return Number(trimmed);
      }

      return value;
    }

    return value;
  },
  z
    .number({
      error: 'O parâmetro "limit" deve ser um número inteiro entre 1 e 100.',
    })
    .int('O parâmetro "limit" deve ser um número inteiro.')
    .min(1, 'O parâmetro "limit" deve ser no mínimo 1.')
    .max(100, 'O parâmetro "limit" deve ser no máximo 100.')
    .default(24),
);

export const entryIdSchema = z.uuid('ID de entrada inválido.');

export const listEntriesQuerySchema = z.object({
  status: z.preprocess(nullableToUndefined, entryStatusSchema.optional()),
  type: z.preprocess(nullableToUndefined, mediaTypeSchema.optional()),
  sort: z.preprocess(
    nullableToUndefined,
    z
      .enum(ENTRY_SORT_FIELDS, {
        error: 'O parâmetro "sort" deve ser "updated_at", "score" ou "title".',
      })
      .default('updated_at'),
  ),
  order: z.preprocess(
    nullableToUndefined,
    z
      .enum(ENTRY_SORT_ORDERS, {
        error: 'O parâmetro "order" deve ser "asc" ou "desc".',
      })
      .default('desc'),
  ),
  limit: listEntriesLimitSchema,
  cursor: z.preprocess(
    nullableToUndefined,
    z.uuid('O parâmetro "cursor" deve ser um UUID válido.').optional(),
  ),
});

export type MediaSnapshotInput = z.infer<typeof mediaSnapshotSchema>;
export type CreateEntryInput = z.infer<typeof createEntrySchema>;
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;
export type ListEntriesQueryInput = z.infer<typeof listEntriesQuerySchema>;
