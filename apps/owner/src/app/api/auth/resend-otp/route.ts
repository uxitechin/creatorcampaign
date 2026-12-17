import { NextResponse, type NextRequest } from 'next/server';
import { ownerResendOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { getSmtpConfigurationStatus, sendEmailViaResend } from '@promo/supabase/smtp';
import { buildOwnerOtpVerificationEmail } from '@promo/supabase/email-templates';
import {
  OWNER_OTP_LENGTH,
  OWNER_OTP_TTL_MS,
  generateFourDigitOtp,
  hashOwnerOtp,
} from '@/lib/owner-otp';

const EXISTING_ACCOUNT_MESSAGE =
  'This email is already registered. Please sign in or use password recovery.';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'OTP resend is unavailable while Supabase backend is disconnected.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-resend:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Registration emails are temporarily limited. Please try again later.',
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownerResendOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Enter a valid email address.' },
      { status: 400 }
    );
  }

  const email = parsed.data.email;

  const cooldown = checkRateLimit(`owner-resend:cooldown:${email}`, 1, 30_000);
  if (!cooldown.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'COOLDOWN_ACTIVE',
        retryAfterSeconds: cooldown.retryAfterSeconds,
        error: `Please wait ${cooldown.retryAfterSeconds} seconds before requesting another OTP.`,
      },
      { status: 429, headers: { 'Retry-After': String(cooldown.retryAfterSeconds) } }
    );
  }

  const smtpStatus = getSmtpConfigurationStatus();
  if (!smtpStatus.resendConfigured) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_SERVICE_UNCONFIGURED',
        error: 'Email verification requires RESEND_API_KEY configured on the server.',
      },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: 'Authentication service unavailable.' }, { status: 503 });
  }

  const [{ data: profileRow }, { data: pubRow }] = await Promise.all([
    admin.from('profiles').select('id, is_active, role').eq('email', email).maybeSingle(),
    admin.from('publisher_profiles').select('user_id, account_status').eq('work_email', email).maybeSingle(),
  ]);

  const userId = profileRow?.id ?? pubRow?.user_id ?? null;
  if (!userId) {
    return NextResponse.json(
      {
        ok: false,
        code: 'NOT_FOUND',
        error: 'No pending registration found for this email. Please complete Step 1 first.',
      },
      { status: 404 }
    );
  }

  if (
    profileRow?.is_active === true ||
    profileRow?.role === 'ADMIN' ||
    profileRow?.role === 'SUPER_ADMIN' ||
    pubRow?.account_status === 'ACTIVE'
  ) {
    return NextResponse.json(
      { ok: false, code: 'ACCOUNT_EXISTS', error: EXISTING_ACCOUNT_MESSAGE },
      { status: 409 }
    );
  }

  const { data: authLookup } = await admin.auth.admin.getUserById(userId);
  if (!authLookup?.user) {
    return NextResponse.json(
      { ok: false, error: 'Pending registration session not found. Please start Step 1 again.' },
      { status: 404 }
    );
  }

  const otpCode = generateFourDigitOtp();
  const otpHash = hashOwnerOtp(userId, email, otpCode);
  const now = Date.now();
  const currentMeta = (authLookup.user.user_metadata ?? {}) as Record<string, unknown>;
  const currentAppMeta = (authLookup.user.app_metadata ?? {}) as Record<string, unknown>;

  const updateRes = await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...currentMeta,
      otp_issued_at: now,
    },
    app_metadata: {
      ...currentAppMeta,
      otp_hash: otpHash,
      otp_issued_at: now,
      otp_expires_at: now + OWNER_OTP_TTL_MS,
      otp_attempts: 0,
    },
  });

  if (updateRes.error) {
    return NextResponse.json(
      { ok: false, error: 'Could not generate a new verification code. Please try again.' },
      { status: 500 }
    );
  }

  const emailPayload = buildOwnerOtpVerificationEmail(otpCode);
  const delivery = await sendEmailViaResend({
    to: email,
    subject: emailPayload.subject,
    html: emailPayload.html,
    text: emailPayload.text,
  });

  if (!delivery.ok) {
    const isSandboxRestriction =
      (delivery.status === 403 || delivery.status === 422) &&
      /own email address|verify a domain/i.test(delivery.error ?? '');
    return NextResponse.json(
      {
        ok: false,
        code: isSandboxRestriction ? 'RESEND_SANDBOX_RESTRICTED' : 'EMAIL_DELIVERY_FAILED',
        error: 'Failed to resend verification email via Resend. Please try again later.',
      },
      { status: isSandboxRestriction ? 403 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    otpLength: OWNER_OTP_LENGTH,
    cooldownSeconds: 30,
    message: 'A new 4-digit verification code has been sent to your email.',
  });
}
