const RESEND_API_URL = 'https://api.resend.com/emails';
const RESEND_TIMEOUT_MS = 5000;
const DEFAULT_EMAIL_FROM = 'Koma <onboarding@resend.dev>';

export interface SendPasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeResetUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid password reset URL protocol.');
  }
  return parsed.toString();
}

function buildPasswordResetEmailContent(params: {
  name: string;
  resetUrl: string;
}): { subject: string; html: string; text: string } {
  const displayName = params.name.trim() || 'Curador Koma';
  const safeName = escapeHtml(displayName);
  const safeUrl = escapeHtml(params.resetUrl);

  const subject = 'Koma — Recuperar palavra-passe / Reset your password';

  const text = [
    `Olá, ${displayName} / Hello, ${displayName}`,
    '',
    'Recebemos um pedido para redefinir a palavra-passe da tua conta Koma.',
    'We received a request to reset the password for your Koma account.',
    '',
    `Redefinir palavra-passe / Reset password: ${params.resetUrl}`,
    '',
    'Este link é válido durante 1 hora. Se não solicitaste esta alteração, podes ignorar este email em segurança.',
    'This link expires in 1 hour. If you did not request this change, you can safely ignore this email.',
    '',
    '— Koma · Neo-Editorial Visual Tracking Studio',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="pt">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#09090D;color:#F5F0E6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090D;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#111118;border:1px solid rgba(245,240,230,0.14);border-radius:20px;padding:36px 32px;">
            <tr>
              <td style="padding-bottom:24px;">
                <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:9px;background-color:#FF4632;color:#FFF8F5;font-weight:800;font-size:15px;">K</span>
                <span style="margin-left:10px;font-size:20px;font-weight:800;color:#F5F0E6;letter-spacing:-0.02em;vertical-align:middle;">Koma</span>
              </td>
            </tr>
            <tr>
              <td style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#FF4632;padding-bottom:8px;">
                SEGURANÇA DE CONTA · ACCOUNT SECURITY
              </td>
            </tr>
            <tr>
              <td style="font-size:24px;font-weight:800;line-height:1.25;color:#F5F0E6;padding-bottom:16px;">
                Redefinir palavra-passe
              </td>
            </tr>
            <tr>
              <td style="font-size:14px;line-height:1.65;color:#A7A1B2;padding-bottom:14px;">
                Olá, <strong style="color:#F5F0E6;">${safeName}</strong>. Recebemos um pedido para criar uma nova palavra-passe para o teu arquivo no Koma.
              </td>
            </tr>
            <tr>
              <td style="font-size:13px;line-height:1.6;color:#A7A1B2;padding-bottom:28px;">
                We received a request to reset your Koma password. Click the button below to choose a new one.
              </td>
            </tr>
            <tr>
              <td style="padding-bottom:28px;">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#FF4632;color:#FFF8F5;font-size:14px;font-weight:700;text-decoration:none;padding:13px 24px;border-radius:12px;">
                  Definir nova palavra-passe →
                </a>
              </td>
            </tr>
            <tr>
              <td style="font-size:12px;line-height:1.6;color:#6E687A;border-top:1px solid rgba(245,240,230,0.08);padding-top:20px;">
                Este link expira em <strong style="color:#A7A1B2;">1 hora</strong>. Se não fizeste este pedido, podes ignorar este email com total segurança — a tua palavra-passe atual permanecerá inalterada.<br /><br />
                This link expires in <strong style="color:#A7A1B2;">1 hour</strong>. If you did not request a reset, you can safely ignore this message.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

export async function sendPasswordResetEmail(
  params: SendPasswordResetEmailParams,
): Promise<void> {
  let validResetUrl: string;
  try {
    validResetUrl = sanitizeResetUrl(params.resetUrl);
  } catch {
    console.error('[Koma Email] Refused to send password reset email with invalid URL.');
    return;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(
        `[Koma Dev Email] RESEND_API_KEY not set — password reset URL: ${validResetUrl}`,
      );
    } else {
      console.warn(
        '[Koma Email] RESEND_API_KEY is not configured in production; password reset email was skipped.',
      );
    }
    return;
  }

  const fromAddress = process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
  const { subject, html, text } = buildPasswordResetEmailContent({
    name: params.name,
    resetUrl: validResetUrl,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, RESEND_TIMEOUT_MS);

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject,
        html,
        text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(
        `[Koma Email] Resend API responded with status ${response.status}.`,
      );
    }
  } catch (error) {
    console.error(
      '[Koma Email] Failed to dispatch password reset email:',
      error instanceof Error ? error.name : 'UnknownError',
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
