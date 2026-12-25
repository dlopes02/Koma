import { randomInt } from 'node:crypto';

export const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;

const USERNAME_MIN_LENGTH = 3;
const USERNAME_BASE_MAX_LENGTH = 22;
const USERNAME_MAX_LENGTH = 30;
const DEFAULT_USERNAME_BASE = 'koma_user';

function sanitizeRawCandidate(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '');
}

function finalizeBase(cleaned: string): string {
  if (!cleaned) {
    return DEFAULT_USERNAME_BASE;
  }

  let base = cleaned;
  if (base.length < USERNAME_MIN_LENGTH) {
    base = `user_${base}`;
  }

  if (base.length > USERNAME_BASE_MAX_LENGTH) {
    base = base
      .slice(0, USERNAME_BASE_MAX_LENGTH)
      .replace(/[_-]+$/g, '');
  }

  if (base.length < USERNAME_MIN_LENGTH) {
    base = base ? `user_${base}` : DEFAULT_USERNAME_BASE;
  }

  return USERNAME_REGEX.test(base) ? base : DEFAULT_USERNAME_BASE;
}

export function buildUsernameBase(params: {
  email?: string | null;
  name?: string | null;
}): string {
  const emailValue = params.email?.trim() ?? '';
  const atIndex = emailValue.indexOf('@');
  const emailPrefix =
    atIndex > 0 ? emailValue.slice(0, atIndex).trim() : emailValue;

  const cleanedEmail = sanitizeRawCandidate(emailPrefix);
  if (cleanedEmail.length > 0) {
    return finalizeBase(cleanedEmail);
  }

  const cleanedName = sanitizeRawCandidate(params.name?.trim() ?? '');
  if (cleanedName.length > 0) {
    return finalizeBase(cleanedName);
  }

  return DEFAULT_USERNAME_BASE;
}

function buildSuffixedCandidate(base: string, suffix: string): string {
  const maxPrefixLength = Math.max(
    USERNAME_MIN_LENGTH,
    USERNAME_MAX_LENGTH - suffix.length,
  );
  const prefix =
    base.slice(0, maxPrefixLength).replace(/[_-]+$/g, '') || 'user';
  return `${prefix}${suffix}`;
}

export async function resolveAvailableUsername(
  base: string,
  isTaken: (candidate: string) => Promise<boolean>,
): Promise<string> {
  const primary = USERNAME_REGEX.test(base)
    ? base
    : buildUsernameBase({ name: base });

  if (!(await isTaken(primary))) {
    return primary;
  }

  for (let suffixNumber = 2; suffixNumber <= 10; suffixNumber += 1) {
    const candidate = buildSuffixedCandidate(primary, `_${suffixNumber}`);
    if (USERNAME_REGEX.test(candidate) && !(await isTaken(candidate))) {
      return candidate;
    }
  }

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const randomSuffix = randomInt(1000, 10000);
    const candidate = buildSuffixedCandidate(primary, `_${randomSuffix}`);
    if (USERNAME_REGEX.test(candidate) && !(await isTaken(candidate))) {
      return candidate;
    }
  }

  const fallbackSuffix = `${Date.now().toString(36).slice(-4)}${randomInt(10, 99)}`;
  return buildSuffixedCandidate(primary, `_${fallbackSuffix}`);
}
