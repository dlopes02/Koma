import { afterEach, describe, expect, it, vi } from 'vitest';

const executeMock = vi.fn();

vi.mock('@/db', () => ({
  db: {
    execute: (...args: unknown[]) => executeMock(...args),
  },
}));

import { GET } from '../route';

describe('GET /api/health', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('returns 200 ok with database connected, latencyMs, timestamp, and Cache-Control: no-store', async () => {
    executeMock.mockResolvedValueOnce([{ '?column?': 1 }]);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
    expect(typeof body.latencyMs).toBe('number');
    expect(body.latencyMs).toBeGreaterThanOrEqual(0);
    expect(typeof body.timestamp).toBe('string');
    expect(executeMock).toHaveBeenCalledTimes(1);
  });

  it('returns 503 degraded without leaking database error details or connection strings', async () => {
    executeMock.mockRejectedValueOnce(
      new Error('connect ECONNREFUSED postgresql://secret_user:secret_pw@db.internal:5432/koma'),
    );

    const response = await GET();
    const rawText = await response.text();
    const body = JSON.parse(rawText) as {
      status: string;
      database: string;
      timestamp: string;
    };

    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(body).toEqual({
      status: 'degraded',
      database: 'error',
      timestamp: expect.any(String),
    });
    expect(rawText).not.toContain('ECONNREFUSED');
    expect(rawText).not.toContain('secret_pw');
    expect(rawText).not.toContain('postgresql://');
  });
});
