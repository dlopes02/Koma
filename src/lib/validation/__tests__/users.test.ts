import { describe, expect, it } from 'vitest';
import {
  publicProfileQuerySchema,
  usernameParamSchema,
} from '../users';

describe('users validation schemas', () => {
  describe('usernameParamSchema', () => {
    it('accepts valid usernames with letters, numbers, underscores and hyphens and trims whitespace', () => {
      expect(usernameParamSchema.parse('  david_koma-02  ')).toBe(
        'david_koma-02',
      );
      expect(usernameParamSchema.parse('abc')).toBe('abc');
      expect(usernameParamSchema.parse('a'.repeat(30))).toBe('a'.repeat(30));
    });

    it('rejects usernames shorter than 3 characters or longer than 30 characters', () => {
      expect(usernameParamSchema.safeParse('ab').success).toBe(false);
      expect(usernameParamSchema.safeParse('   a  ').success).toBe(false);
      expect(usernameParamSchema.safeParse('a'.repeat(31)).success).toBe(false);
    });

    it('rejects usernames with invalid characters or spaces inside', () => {
      expect(usernameParamSchema.safeParse('david lopes').success).toBe(false);
      expect(usernameParamSchema.safeParse('david@koma').success).toBe(false);
      expect(usernameParamSchema.safeParse('david.koma').success).toBe(false);
      expect(usernameParamSchema.safeParse('../admin').success).toBe(false);
    });
  });

  describe('publicProfileQuerySchema', () => {
    it('applies defaults when optional query parameters are null or omitted', () => {
      const parsed = publicProfileQuerySchema.parse({
        status: null,
        type: null,
        sort: null,
        order: null,
        limit: null,
        cursor: null,
      });

      expect(parsed).toEqual({
        status: undefined,
        type: undefined,
        sort: 'updated_at',
        order: 'desc',
        limit: 24,
        cursor: undefined,
      });
    });

    it('validates custom filter and cursor parameters', () => {
      const cursor = '11111111-1111-4111-8111-111111111111';
      const parsed = publicProfileQuerySchema.parse({
        status: 'completed',
        type: 'anime',
        sort: 'score',
        order: 'desc',
        limit: '48',
        cursor,
      });

      expect(parsed).toEqual({
        status: 'completed',
        type: 'anime',
        sort: 'score',
        order: 'desc',
        limit: 48,
        cursor,
      });
    });
  });
});
