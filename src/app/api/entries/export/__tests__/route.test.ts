import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession } from '@/lib/auth';
import { resetRateLimitStore } from '@/lib/security/rate-limit';

const orderByMock = vi.fn();
const whereMock = vi.fn();
const innerJoinMock = vi.fn();
const fromMock = vi.fn();
const selectMock = vi.fn();

vi.mock('@/db', () => ({
  db: {
    select: (...args: unknown[]) => selectMock(...args),
  },
}));

vi.mock('@/lib/auth', () => ({
  getSessionFromHeaders: vi.fn(),
}));

import { getSessionFromHeaders } from '@/lib/auth';
import { GET, neutralizeCsvFormulaInjection } from '../route';

const getSessionMock = vi.mocked(getSessionFromHeaders);

const mockSession: AuthSession = {
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    username: 'koma_curator',
    name: 'Koma Curator',
    email: 'strictly-private@koma.app',
    avatarUrl: null,
    bio: 'Sci-fi & anime.',
  },
  session: {
    id: '22222222-2222-4222-8222-222222222222',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  },
};

const sampleDbRows = [
  {
    entry: {
      id: '33333333-3333-4333-8333-333333333333',
      status: 'completed' as const,
      progress: 28,
      score: 10,
      review: '=SUM(A1), "obra-prima"\nimperdível',
      updatedAt: new Date('2026-04-01T18:30:00.000Z'),
    },
    media: {
      id: '44444444-4444-4444-8444-444444444444',
      externalId: '154587',
      source: 'anilist' as const,
      type: 'anime' as const,
      title: '+cmd|calc',
      posterUrl: 'https://s4.anilist.co/frieren.jpg',
      releaseYear: 2023,
      totalEpisodes: 28,
    },
  },
  {
    entry: {
      id: '55555555-5555-4555-8555-555555555555',
      status: 'watching' as const,
      progress: 6,
      score: null,
      review: '@alert(1)',
      updatedAt: new Date('2026-03-20T10:00:00.000Z'),
    },
    media: {
      id: '66666666-6666-4666-8666-666666666666',
      externalId: '95396',
      source: 'tmdb' as const,
      type: 'tv' as const,
      title: 'Severance, Season 2',
      posterUrl: null,
      releaseYear: 2022,
      totalEpisodes: 19,
    },
  },
];

describe('GET /api/entries/export', () => {
  beforeEach(() => {
    resetRateLimitStore();
    orderByMock.mockReset().mockResolvedValue(sampleDbRows);
    whereMock.mockReset().mockReturnValue({ orderBy: orderByMock });
    innerJoinMock.mockReset().mockReturnValue({ where: whereMock });
    fromMock.mockReset().mockReturnValue({ innerJoin: innerJoinMock });
    selectMock.mockReset().mockReturnValue({ from: fromMock });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('returns 401 UNAUTHORIZED when session is missing', async () => {
    getSessionMock.mockResolvedValueOnce(null);

    const request = new NextRequest(
      'http://localhost:3000/api/entries/export?format=json',
    );
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe('UNAUTHORIZED');
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_ERROR for unsupported export format', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);

    const request = new NextRequest(
      'http://localhost:3000/api/entries/export?format=xml',
    );
    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('returns 200 downloadable JSON archive without exposing email or userId', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);

    const request = new NextRequest('http://localhost:3000/api/entries/export');
    const response = await GET(request);
    const rawText = await response.text();
    const parsed = JSON.parse(rawText) as {
      exportedAt: string;
      username: string;
      totalEntries: number;
      entries: unknown[];
    };

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Disposition')).toMatch(
      /^attachment; filename="koma-library-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    expect(parsed.username).toBe('koma_curator');
    expect(parsed.totalEntries).toBe(2);
    expect(parsed.entries).toHaveLength(2);
    expect(rawText).not.toContain('strictly-private@koma.app');
    expect(rawText).not.toContain('email');
    expect(rawText).not.toContain('userId');
    expect(rawText).not.toContain(mockSession.user.id);
  });

  it('returns 200 RFC 4180 CSV with UTF-8 BOM, quote escaping, and CSV formula injection neutralization', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);

    const request = new NextRequest(
      'http://localhost:3000/api/entries/export?format=csv',
    );
    const response = await GET(request);
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    // UTF-8 BOM bytes: EF BB BF
    expect(bytes[0]).toBe(0xef);
    expect(bytes[1]).toBe(0xbb);
    expect(bytes[2]).toBe(0xbf);

    const csvText = new TextDecoder('utf-8', { ignoreBOM: false }).decode(
      bytes,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Content-Type')).toContain('text/csv');
    expect(response.headers.get('Content-Disposition')).toMatch(
      /^attachment; filename="koma-library-\d{4}-\d{2}-\d{2}\.csv"$/,
    );

    expect(csvText).toContain(
      'title,type,source,external_id,release_year,status,progress,total_episodes,score,review,updated_at\r\n',
    );
    expect(csvText).toContain("'+cmd|calc");
    expect(csvText).toContain(
      '"\'=SUM(A1), ""obra-prima""\nimperdível"',
    );
    expect(csvText).toContain("'"+'@alert(1)');
    expect(csvText).toContain('"Severance, Season 2"');
    expect(csvText).not.toContain('strictly-private@koma.app');

    expect(neutralizeCsvFormulaInjection('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(neutralizeCsvFormulaInjection('+cmd')).toBe("'+cmd");
    expect(neutralizeCsvFormulaInjection('-2+3')).toBe("'-2+3");
    expect(neutralizeCsvFormulaInjection('@alert')).toBe("'@alert");
    expect(neutralizeCsvFormulaInjection('\tcmd')).toBe("'\tcmd");
    expect(neutralizeCsvFormulaInjection('\rcmd')).toBe("'\rcmd");
    expect(neutralizeCsvFormulaInjection('Safe review')).toBe('Safe review');
  });
});
