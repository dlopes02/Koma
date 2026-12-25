import { describe, expect, it } from 'vitest';
import { dictionaries, getIntlLocale } from '../dictionaries';

function collectLeafPaths(
  node: unknown,
  prefix = '',
): { path: string; value: unknown }[] {
  if (Array.isArray(node)) {
    return node.flatMap((item, index) =>
      collectLeafPaths(item, `${prefix}[${index}]`),
    );
  }

  if (node !== null && typeof node === 'object') {
    return Object.keys(node)
      .sort()
      .flatMap((key) => {
        const nextPrefix = prefix ? `${prefix}.${key}` : key;
        return collectLeafPaths(
          (node as Record<string, unknown>)[key],
          nextPrefix,
        );
      });
  }

  return [{ path: prefix, value: node }];
}

describe('i18n dictionaries', () => {
  it('exposes matching key trees for pt and en with zero empty strings', () => {
    const ptLeaves = collectLeafPaths(dictionaries.pt);
    const enLeaves = collectLeafPaths(dictionaries.en);

    expect(ptLeaves.map((entry) => entry.path)).toEqual(
      enLeaves.map((entry) => entry.path),
    );

    for (const leaf of ptLeaves) {
      expect(typeof leaf.value).toBe('string');
      expect((leaf.value as string).trim().length).toBeGreaterThan(0);
    }

    for (const leaf of enLeaves) {
      expect(typeof leaf.value).toBe('string');
      expect((leaf.value as string).trim().length).toBeGreaterThan(0);
    }
  });

  it('maps locales to deterministic Intl locale tags', () => {
    expect(getIntlLocale('pt')).toBe('pt-PT');
    expect(getIntlLocale('en')).toBe('en-US');
  });
});
