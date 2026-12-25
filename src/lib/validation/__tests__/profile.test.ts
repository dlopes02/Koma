import { describe, expect, it } from 'vitest';
import { updateProfileSchema } from '../profile';

describe('updateProfileSchema', () => {
  it('accepts a valid trimmed name without avatarUrl', () => {
    const parsed = updateProfileSchema.parse({
      name: '  David Lopes  ',
    });

    expect(parsed).toEqual({
      name: 'David Lopes',
      avatarUrl: undefined,
    });
  });

  it('rejects empty, whitespace-only, or overly long names', () => {
    expect(updateProfileSchema.safeParse({ name: '' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(
      updateProfileSchema.safeParse({ name: 'a'.repeat(81) }).success,
    ).toBe(false);
  });

  it('normalizes empty or whitespace avatarUrl to null and accepts explicit null', () => {
    expect(updateProfileSchema.parse({ avatarUrl: '' })).toEqual({
      name: undefined,
      avatarUrl: null,
    });

    expect(updateProfileSchema.parse({ avatarUrl: '   ' })).toEqual({
      name: undefined,
      avatarUrl: null,
    });

    expect(updateProfileSchema.parse({ avatarUrl: null })).toEqual({
      name: undefined,
      avatarUrl: null,
    });
  });

  it('accepts valid http and https avatar URLs and trims surrounding whitespace', () => {
    expect(
      updateProfileSchema.parse({
        name: 'Koma User',
        avatarUrl: '  https://cdn.example.com/avatars/koma.png  ',
      }),
    ).toEqual({
      name: 'Koma User',
      avatarUrl: 'https://cdn.example.com/avatars/koma.png',
    });

    expect(
      updateProfileSchema.parse({
        avatarUrl: 'http://cdn.example.com/avatar.jpg',
      }),
    ).toEqual({
      name: undefined,
      avatarUrl: 'http://cdn.example.com/avatar.jpg',
    });
  });

  it('rejects unsafe protocols, malformed URLs, and avatarUrl longer than 500 chars', () => {
    expect(
      updateProfileSchema.safeParse({ avatarUrl: 'javascript:alert(1)' })
        .success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        avatarUrl: 'data:image/png;base64,AAAA',
      }).success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        avatarUrl: 'ftp://files.example.com/avatar.png',
      }).success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({ avatarUrl: 'not-a-valid-url' }).success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        avatarUrl: `https://example.com/${'a'.repeat(490)}`,
      }).success,
    ).toBe(false);
  });

  it('rejects empty payloads with neither name nor avatarUrl', () => {
    const result = updateProfileSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

