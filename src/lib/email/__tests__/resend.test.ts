import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendPasswordResetEmail } from '../resend';

describe('sendPasswordResetEmail', () => {
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalEmailFrom = process.env.EMAIL_FROM;

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = originalApiKey;
    }

    if (originalEmailFrom === undefined) {
      delete process.env.EMAIL_FROM;
    } else {
      process.env.EMAIL_FROM = originalEmailFrom;
    }

    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('dispatches editorial HTML and plain-text email via Resend when RESEND_API_KEY is configured', async () => {
    process.env.RESEND_API_KEY = 're_test_secret_key';
    process.env.EMAIL_FROM = 'Koma <noreply@koma-list.vercel.app>';

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await sendPasswordResetEmail({
      to: 'curator@koma.app',
      name: 'David <Curator>',
      resetUrl: 'https://koma-list.vercel.app/reset-password?token=abc123',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer re_test_secret_key',
      'Content-Type': 'application/json',
    });

    const payload = JSON.parse(String(init.body)) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
      text: string;
    };

    expect(payload.from).toBe('Koma <noreply@koma-list.vercel.app>');
    expect(payload.to).toEqual(['curator@koma.app']);
    expect(payload.html).toContain('#09090D');
    expect(payload.html).toContain('#FF4632');
    expect(payload.html).toContain('David &lt;Curator&gt;');
    expect(payload.html).toContain(
      'https://koma-list.vercel.app/reset-password?token=abc123',
    );
    expect(payload.text).toContain('1 hora');
    expect(payload.text).toContain(
      'https://koma-list.vercel.app/reset-password?token=abc123',
    );
  });

  it('falls back safely without throwing or calling fetch when RESEND_API_KEY is absent', async () => {
    delete process.env.RESEND_API_KEY;
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      sendPasswordResetEmail({
        to: 'curator@koma.app',
        name: 'David',
        resetUrl: 'http://localhost:3000/reset-password?token=dev_token',
      }),
    ).resolves.toBeUndefined();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalledTimes(1);
  });
});
