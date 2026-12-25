export function resolveSiteUrl(): URL {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) {
      continue;
    }

    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    try {
      return new URL(withProtocol);
    } catch {
      // Try next candidate when env var is malformed
    }
  }

  if (process.env.NODE_ENV === 'production') {
    return new URL('https://koma-list.vercel.app');
  }

  return new URL('http://localhost:3000');
}

export function resolveSiteOrigin(): string {
  return resolveSiteUrl().origin;
}
