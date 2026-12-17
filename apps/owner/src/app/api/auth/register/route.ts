import { NextResponse, type NextRequest } from 'next/server';
import { ownerStep1Schema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { getSmtpConfigurationStatus, sendEmailViaResend } from '@promo/supabase/smtp';
import { buildOwnerOtpVerificationEmail } from '@promo/supabase/email-templates';
import {
  OWNER_OTP_LENGTH,
  OWNER_OTP_TTL_MS,
  generateFourDigitOtp,
  hashOwnerOtp,
  maskEmailAddress,
} from '@/lib/owner-otp';

const RATE_LIMIT_MESSAGE = 'Registration emails are temporarily limited. Please try again later.';
const EXISTING_ACCOUNT_MESSAGE =
  'This email is already registered. Please sign in or use password recovery.';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Registration is unavailable while Supabase backend is disconnected.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-register:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid registration payload.' }, { status: 400 });
  }

  const parsed = ownerStep1Schema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: firstIssue?.message || 'Please complete all required business and contact details.',
      },
      { status: 400 }
    );
  }

  const v = parsed.data;

  const emailLimit = checkRateLimit(`owner-register:email:${v.email}`, 4, 15 * 60_000);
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
        error: 'Email verification requires RESEND_API_KEY configured on the server.',
      },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  const supabase = await createServerSupabaseClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      { ok: false, error: 'Authentication service unavailable.' },
      { status: 503 }
    );
  }

  const [settingsResult, existingProfileResult, existingPubResult] = await Promise.all([
    admin
      .from('platform_settings')
      .select('allow_owner_registration')
      .eq('id', 'global_settings')
      .maybeSingle(),
    admin.from('profiles').select('id, is_active, role').eq('email', v.email).maybeSingle(),
    admin
      .from('publisher_profiles')
      .select('id, user_id, account_status')
      .eq('work_email', v.email)
      .maybeSingle(),
  ]);

  if (settingsResult.data && settingsResult.data.allow_owner_registration === false) {
    return NextResponse.json(
      {
        ok: false,
        code: 'REGISTRATION_DISABLED',
        error: 'Self-registration is currently disabled. Contact an administrator to be invited.',
      },
      { status: 403 }
    );
  }

  const userMetadata = {
    full_name: v.fullName,
    business_name: v.businessName,
    business_type: v.businessType,
    address_line_1: v.addressLine1,
    address_line_2: v.addressLine2 || '',
    city: v.city,
    state: v.state,
    postal_code: v.postalCode,
    country: v.country,
    website_url: v.websiteUrl || '',
    phone: v.phone,
    registration_state: 'PENDING_OTP',
  };

  let pendingUserId: string | null = null;
  let existingAppMeta: Record<string, unknown> = {};
  const matchedUserId = existingProfileResult.data?.id ?? existingPubResult.data?.user_id ?? null;

  if (matchedUserId) {
    const { data: authLookup } = await admin.auth.admin.getUserById(matchedUserId);
    const isCompleted =
      existingProfileResult.data?.is_active === true ||
      existingProfileResult.data?.role === 'ADMIN' ||
      existingProfileResult.data?.role === 'SUPER_ADMIN' ||
      existingPubResult.data?.account_status === 'ACTIVE';

    if (isCompleted) {
      return NextResponse.json(
        { ok: false, code: 'ACCOUNT_EXISTS', error: EXISTING_ACCOUNT_MESSAGE },
        { status: 409 }
      );
    }

    if (authLookup?.user) {
      pendingUserId = authLookup.user.id;
      existingAppMeta = (authLookup.user.app_metadata ?? {}) as Record<string, unknown>;
    }
  }

  if (!pendingUserId) {
    const created = await admin.auth.admin.createUser({
      email: v.email,
      email_confirm: false,
      user_metadata: userMetadata,
    });

    if (created.error || !created.data?.user?.id) {
      const msg = created.error?.message?.toLowerCase() ?? '';
      if (msg.includes('already') || msg.includes('exists')) {
        return NextResponse.json(
          { ok: false, code: 'ACCOUNT_EXISTS', error: EXISTING_ACCOUNT_MESSAGE },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, code: 'SIGNUP_FAILED', error: 'Could not initialize registration. Please try again.' },
        { status: 400 }
      );
    }
    pendingUserId = created.data.user.id;
    existingAppMeta = (created.data.user.app_metadata ?? {}) as Record<string, unknown>;
  }

  const otpCode = generateFourDigitOtp();
  const otpHash = hashOwnerOtp(pendingUserId, v.email, otpCode);
  const now = Date.now();

  const updateRes = await admin.auth.admin.updateUserById(pendingUserId, {
    user_metadata: {
      ...userMetadata,
      otp_issued_at: now,
    },
    app_metadata: {
      ...existingAppMeta,
      otp_hash: otpHash,
      otp_issued_at: now,
      otp_expires_at: now + OWNER_OTP_TTL_MS,
      otp_attempts: 0,
    },
  });

  if (updateRes.error) {
    return NextResponse.json(
      { ok: false, code: 'OTP_GENERATION_FAILED', error: 'Could not generate a verification code. Please try again.' },
      { status: 500 }
    );
  }

  const emailPayload = buildOwnerOtpVerificationEmail(otpCode);
  const delivery = await sendEmailViaResend({
    to: v.email,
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
        error: isSandboxRestriction
          ? 'Email delivery is in Resend sandbox mode. Verify a custom sending domain in Resend to send OTPs to external addresses.'
          : 'Failed to send verification code via Resend. Please try again shortly.',
      },
      { status: isSandboxRestriction ? 403 : 502 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      verificationMode: 'otp',
      otpLength: OWNER_OTP_LENGTH,
      maskedEmail: maskEmailAddress(v.email),
      cooldownSeconds: 30,
      message: "We've sent a 4-digit verification code to your registered business email address.",
    },
    { status: 201 }
  );
}
