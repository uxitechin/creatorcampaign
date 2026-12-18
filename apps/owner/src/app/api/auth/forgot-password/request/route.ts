import { NextResponse, type NextRequest } from 'next/server';
import { ownerResendOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { getSmtpConfigurationStatus, sendEmailViaResend } from '@promo/supabase/smtp';
import { buildOwnerPasswordResetOtpEmail } from '@promo/supabase/email-templates';
import {
  OWNER_OTP_LENGTH,
  OWNER_OTP_TTL_MS,
  generateFourDigitOtp,
  hashOwnerOtp,
  maskEmailAddress,
} from '@/lib/owner-otp';
import { lookupActiveOwnerForReset } from '@/lib/forgot-password-server';

const RATE_LIMIT_MESSAGE = 'Reset code requests are temporarily limited. Please wait a moment.';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Password recovery requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-forgot-req:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownerResendOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: parsed.error.issues[0]?.message || 'Enter your registered Business Owner email.',
      },
      { status: 400 }
    );
  }

  const { email } = parsed.data;

  const emailLimit = checkRateLimit(`owner-forgot-req:email:${email}`, 4, 15 * 60_000);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds) } }
    );
  }

  const smtpStatus = getSmtpConfigurationStatus();
  if (!smtpStatus.resendConfigured) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_SERVICE_UNCONFIGURED',
        error: 'Password reset emails require RESEND_API_KEY configured on the server.',
      },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Authentication service unavailable.' },
      { status: 503 }
    );
  }

  const lookup = await lookupActiveOwnerForReset(admin, email);
  if (!lookup.ok) {
    return NextResponse.json(
      { ok: false, code: lookup.code, error: lookup.error },
      { status: lookup.status }
    );
  }

  const existingAppMeta = (lookup.user.app_metadata ?? {}) as Record<string, unknown>;
  const lastSentAt =
    typeof existingAppMeta.reset_otp_sent_at === 'number' ? existingAppMeta.reset_otp_sent_at : 0;
  const elapsedMs = Date.now() - lastSentAt;
  if (elapsedMs < 25_000) {
    const waitSeconds = Math.ceil((25_000 - elapsedMs) / 1000);
    return NextResponse.json(
      {
        ok: false,
        code: 'COOLDOWN_ACTIVE',
        retryAfterSeconds: waitSeconds,
        error: `Please wait ${waitSeconds} seconds before requesting another 4-digit code.`,
      },
      { status: 429, headers: { 'Retry-After': String(waitSeconds) } }
    );
  }

  const otpCode = generateFourDigitOtp();
  const otpHash = hashOwnerOtp(lookup.user.id, lookup.email, otpCode, 'reset');
  const now = Date.now();

  const updateMeta = await admin.auth.admin.updateUserById(lookup.user.id, {
    app_metadata: {
      ...existingAppMeta,
      reset_otp_hash: otpHash,
      reset_otp_expires_at: now + OWNER_OTP_TTL_MS,
      reset_otp_attempts: 0,
      reset_otp_sent_at: now,
      reset_otp_verified_at: null,
      reset_otp_verified_expires_at: null,
    },
  });

  if (updateMeta.error) {
    return NextResponse.json(
      { ok: false, error: 'Could not initialize password reset code. Please try again.' },
      { status: 500 }
    );
  }

  const emailContent = buildOwnerPasswordResetOtpEmail(otpCode);
  const delivery = await sendEmailViaResend({
    to: lookup.email,
    subject: emailContent.subject,
    html: emailContent.html,
    text: emailContent.text,
  });

  if (!delivery.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_DELIVERY_FAILED',
        error: delivery.error || 'Could not deliver reset verification code right now.',
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    maskedEmail: maskEmailAddress(lookup.email),
    otpLength: OWNER_OTP_LENGTH,
    cooldownSeconds: 30,
  });
}
