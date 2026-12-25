import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSession } from '@/lib/auth';
import { resetRateLimitStore } from '@/lib/security/rate-limit';

const returningMock = vi.fn();
const whereMock = vi.fn();
const setMock = vi.fn();
const updateMock = vi.fn();

vi.mock('@/db', () => ({
  db: {
    update: (...args: unknown[]) => updateMock(...args),
  },
}));

vi.mock('@/lib/auth', () => ({
  getSessionFromHeaders: vi.fn(),
}));

import { getSessionFromHeaders } from '@/lib/auth';
import { PATCH } from '../route';

const getSessionMock = vi.mocked(getSessionFromHeaders);

const mockSession: AuthSession = {
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    username: 'koma_user',
    name: 'Koma User',
    email: 'private@koma.app',
    avatarUrl: null,
    bio: null,
  },
  session: {
    id: '22222222-2222-4222-8222-222222222222',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  },
};

describe('PATCH /api/profile', () => {
  beforeEach(() => {
    resetRateLimitStore();
    returningMock.mockReset();
    whereMock.mockReset().mockReturnValue({ returning: returningMock });
    setMock.mockReset().mockReturnValue({ where: whereMock });
    updateMock.mockReset().mockReturnValue({ set: setMock });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('returns 401 UNAUTHORIZED when session is missing', async () => {
    getSessionMock.mockResolvedValueOnce(null);

    const request = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'Novo Nome' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe('UNAUTHORIZED');
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_ERROR for malformed JSON', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);

    const request = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: '{invalid-json',
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 400 VALIDATION_ERROR for invalid payload, overly long bio, or unsafe avatar URL', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);

    const emptyRequest = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({}),
      headers: { 'Content-Type': 'application/json' },
    });
    const emptyResponse = await PATCH(emptyRequest);
    const emptyBody = await emptyResponse.json();

    expect(emptyResponse.status).toBe(400);
    expect(emptyBody.error.code).toBe('VALIDATION_ERROR');
    expect(emptyBody.error.details).toBeDefined();

    getSessionMock.mockResolvedValueOnce(mockSession);

    const xssRequest = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        avatarUrl: 'javascript:alert(1)',
        bio: 'b'.repeat(161),
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const xssResponse = await PATCH(xssRequest);
    const xssBody = await xssResponse.json();

    expect(xssResponse.status).toBe(400);
    expect(xssBody.error.code).toBe('VALIDATION_ERROR');
    expect(xssBody.error.details?.avatarUrl).toBeDefined();
    expect(xssBody.error.details?.bio).toBeDefined();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('returns 200 OK with Cache-Control: no-store, updates bio, and never exposes email', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);
    returningMock.mockResolvedValueOnce([
      {
        id: mockSession.user.id,
        name: 'David Lopes',
        username: 'koma_user',
        avatarUrl: 'https://cdn.example.com/avatar.png',
        bio: 'Curador de cinema, TV e anime.',
      },
    ]);

    const request = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: '  David Lopes  ',
        avatarUrl: 'https://cdn.example.com/avatar.png',
        bio: '  Curador de cinema, TV e anime.  ',
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(body).toEqual({
      id: mockSession.user.id,
      name: 'David Lopes',
      username: 'koma_user',
      avatarUrl: 'https://cdn.example.com/avatar.png',
      bio: 'Curador de cinema, TV e anime.',
    });
    expect(body).not.toHaveProperty('email');
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'David Lopes',
        avatarUrl: 'https://cdn.example.com/avatar.png',
        bio: 'Curador de cinema, TV e anime.',
        updatedAt: expect.any(Date),
      }),
    );
  });

  it('normalizes empty avatarUrl and bio strings to null on update', async () => {
    getSessionMock.mockResolvedValueOnce(mockSession);
    returningMock.mockResolvedValueOnce([
      {
        id: mockSession.user.id,
        name: 'Koma User',
        username: 'koma_user',
        avatarUrl: null,
        bio: null,
      },
    ]);

    const request = new NextRequest('http://localhost:3000/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ avatarUrl: '   ', bio: '   ' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.avatarUrl).toBeNull();
    expect(body.bio).toBeNull();
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: null,
        bio: null,
        updatedAt: expect.any(Date),
      }),
    );
  });
});
