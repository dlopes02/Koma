import { z } from 'zod';

const profileNameSchema = z
  .string({
    error: 'O nome deve ser uma string válida.',
  })
  .trim()
  .min(1, 'O nome não pode estar vazio.')
  .max(80, 'O nome não pode exceder 80 caracteres.');

const avatarUrlStringSchema = z
  .string({
    error: 'O URL do avatar deve ser uma string válida.',
  })
  .trim()
  .max(500, 'O URL do avatar não pode exceder 500 caracteres.')
  .transform((value) => (value.length === 0 ? null : value))
  .refine(
    (value) => {
      if (value === null) {
        return true;
      }

      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    {
      error: 'O URL do avatar deve ser um URL http:// ou https:// válido.',
    },
  );

const bioStringSchema = z
  .string({
    error: 'A biografia deve ser uma string válida.',
  })
  .trim()
  .max(160, 'A biografia não pode exceder 160 caracteres.')
  .transform((value) => (value.length === 0 ? null : value));

export const updateProfileSchema = z
  .object({
    name: profileNameSchema.optional(),
    avatarUrl: z.union([avatarUrlStringSchema, z.null()]).optional(),
    bio: z.union([bioStringSchema, z.null()]).optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.avatarUrl !== undefined ||
      value.bio !== undefined,
    {
      error:
        'Pelo menos um campo ("name", "avatarUrl" ou "bio") deve ser fornecido.',
    },
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
