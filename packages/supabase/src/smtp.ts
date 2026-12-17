export interface SmtpConfigurationStatus {
  provider: 'resend' | 'smtp' | 'supabase-builtin';
  configured: boolean;
  resendConfigured: boolean;
  customSmtpEnvConfigured: boolean;
  fromEmail: string;
  smtpHost: string | null;
  smtpPort: number;
}

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResult {
  ok: boolean;
  configured: boolean;
  provider: 'resend' | 'none';
  status?: number;
  messageId?: string;
  errorCode?: string;
  error?: string;
}

function assertServerOnly() {
  if (typeof window !== 'undefined') {
    throw new Error('SMTP helpers may only execute on the server.');
  }
}

/**
 * Inspects server-side SMTP / Resend readiness without ever exposing credentials.
 * In production, configure Custom SMTP in Supabase Auth (smtp.resend.com:465) AND/OR
 * set RESEND_API_KEY + SMTP_* in server-only environment variables.
 */
export function getSmtpConfigurationStatus(): SmtpConfigurationStatus {
  assertServerOnly();

  const resendApiKey = process.env.RESEND_API_KEY?.trim() || '';
  const smtpHost = process.env.SMTP_HOST?.trim() || null;
  const smtpPort = Number(process.env.SMTP_PORT || '465') || 465;
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const smtpPass = process.env.SMTP_PASS?.trim() || '';
  const fromEmail =
    process.env.SMTP_FROM_EMAIL?.trim() || 'CREATORS CAMPAIGN <noreply@creatorcampaign.in>';

  const resendConfigured = Boolean(resendApiKey);
  const customSmtpEnvConfigured = Boolean(smtpHost && smtpUser && smtpPass);

  return {
    provider: resendConfigured ? 'resend' : customSmtpEnvConfigured ? 'smtp' : 'supabase-builtin',
    configured: resendConfigured || customSmtpEnvConfigured,
    resendConfigured,
    customSmtpEnvConfigured,
    fromEmail,
    smtpHost,
    smtpPort,
  };
}

/**
 * Server-only helper for transactional email dispatch via Resend REST API.
 * Requires RESEND_API_KEY in server environment variables.
 */
export async function sendEmailViaResend(payload: SendEmailPayload): Promise<SendEmailResult> {
  assertServerOnly();

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return {
      ok: false,
      configured: false,
      provider: 'none',
      error: 'RESEND_API_KEY is not configured in server environment variables.',
    };
  }

  const fromEmail =
    process.env.SMTP_FROM_EMAIL?.trim() || 'CREATORS CAMPAIGN <noreply@creatorcampaign.in>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as {
      name?: string;
      message?: string;
    };
    return {
      ok: false,
      configured: true,
      provider: 'resend',
      status: response.status,
      errorCode: errBody.name || `http_${response.status}`,
      error:
        errBody.message || `Email provider returned HTTP ${response.status}.`,
    };
  }

  const json = (await response.json().catch(() => ({}))) as { id?: string };
  return {
    ok: true,
    configured: true,
    provider: 'resend',
    status: response.status,
    messageId: json.id,
  };
}
