import { z } from 'zod';

const SEARCH_TYPES = ['all', 'movie', 'tv', 'anime'] as const;

const searchTypeSchema = z.preprocess(
  (value) => (value === null || value === undefined ? undefined : value),
  z
    .enum(SEARCH_TYPES, {
      error: 'O parâmetro "type" deve ser "all", "movie", "tv" ou "anime".',
    })
    .default('all'),
);

const searchLimitSchema = z.preprocess(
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
      error: 'O parâmetro "limit" deve ser um número inteiro entre 1 e 30.',
    })
    .int('O parâmetro "limit" deve ser um número inteiro.')
    .min(1, 'O parâmetro "limit" deve ser no mínimo 1.')
    .max(30, 'O parâmetro "limit" deve ser no máximo 30.')
    .default(20),
);

export const searchQuerySchema = z.object({
  q: z
    .string({
      error: 'O parâmetro "q" é obrigatório.',
    })
    .trim()
    .min(2, 'O parâmetro "q" deve ter pelo menos 2 caracteres.')
    .max(100, 'O parâmetro "q" não pode exceder 100 caracteres.'),
  type: searchTypeSchema,
  limit: searchLimitSchema,
});

export type SearchQueryInput = z.infer<typeof searchQuerySchema>;
