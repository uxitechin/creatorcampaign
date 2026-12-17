import { NextResponse, type NextRequest } from 'next/server';
import { ownerRegisterSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { getSmtpConfigurationStatus, sendEmailViaResend } from '@promo/supabase/smtp';
import { buildOwnerOtpVerificationEmail } from '@promo/supabase/email-templates';

const RATE_LIMIT_MESSAGE = 'Registration emails are temporarily limited. Please try again later.';

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'your email address';
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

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
  const ipLimit = checkRateLimit(`owner-register:ip:${ip}`, 8, 10 * 60_000);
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

  const parsed = ownerRegisterSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: firstIssue?.message || 'Please review all required registration fields.',
      },
      { status: 400 }
    );
  }

  // confirmPassword is verified above and discarded immediately; never store or forward it
  const { fullName, businessName, businessType, city, email, phone, password } = parsed.data;

  const emailLimit = checkRateLimit(`owner-register:email:${email}`, 3, 15 * 60_000);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: RATE_LIMIT_MESSAGE },
      { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds) } }
    );
  }

  const admin = createSupabaseAdminClient();
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: 'Authentication client unavailable.' },
      { status: 503 }
    );
  }

  const [settingsResult, existingProfileResult] = await Promise.all([
    (admin ?? supabase)
      .from('platform_settings')
      .select('allow_owner_registration')
      .eq('id', 'global_settings')
      .maybeSingle(),
    admin
      ? admin.from('profiles').select('id, is_active').eq('email', email).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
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
    full_name: fullName,
    business_name: businessName,
    business_type: businessType,
    city,
    phone,
  };

  let existingUnconfirmedUserId: string | null = null;
  if (existingProfileResult.data && admin) {
    const { data: authLookup } = await admin.auth.admin.getUserById(existingProfileResult.data.id);
    const isConfirmed =
      Boolean(authLookup?.user?.email_confirmed_at) || existingProfileResult.data.is_active === true;

    if (isConfirmed) {
      return NextResponse.json(
        {
          ok: false,
          code: 'ACCOUNT_EXISTS',
          error: 'An account with this work email already exists. Please sign in or reset your password.',
        },
        { status: 409 }
      );
    }

    if (authLookup?.user) {
      existingUnconfirmedUserId = authLookup.user.id;
      await admin.auth.admin.updateUserById(existingUnconfirmedUserId, {
        password,
        user_metadata: userMetadata,
      });
    }
  }

  const smtpStatus = getSmtpConfigurationStatus();

  if (admin && smtpStatus.resendConfigured) {
    const linkResult = existingUnconfirmedUserId
      ? await admin.auth.admin.generateLink({
          type: 'magiclink',
          email,
        })
      : await admin.auth.admin.generateLink({
          type: 'signup',
          email,
          password,
          options: {
            data: userMetadata,
          },
        });

    if (linkResult.error || !linkResult.data?.properties?.email_otp) {
      const msg = linkResult.error?.message?.toLowerCase() ?? '';
      if (msg.includes('already registered') || msg.includes('already exists')) {
        return NextResponse.json(
          {
            ok: false,
            code: 'ACCOUNT_EXISTS',
            error: 'An account with this work email already exists. Please sign in or reset your password.',
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          code: 'SIGNUP_FAILED',
          error: 'Could not generate verification code. Please check your details and try again.',
        },
        { status: 400 }
      );
    }

    const emailOtp = linkResult.data.properties.email_otp;
    const emailPayload = buildOwnerOtpVerificationEmail(emailOtp);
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
          error: isSandboxRestriction
            ? 'Email delivery is currently in Resend sandbox mode (onboarding@resend.dev). Verify a custom sending domain in Resend to deliver OTP emails to external addresses.'
            : 'Failed to send verification code via Resend. Please try again shortly.',
        },
        { status: isSandboxRestriction ? 403 : 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        verificationMode: 'otp',
        otpLength: emailOtp.length,
        maskedEmail: maskEmailAddress(email),
        deliveryProvider: 'resend',
        cooldownSeconds: 30,
        message: "We've sent a verification code to your email address.",
      },
      { status: 201 }
    );
  }

  // Standard Supabase Auth SMTP fallback (requires Custom SMTP & {{ .Token }} template in Supabase Dashboard)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: userMetadata,
    },
  });

  if (error) {
    const rawDetail = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
    if (
      error.status === 429 ||
      rawDetail.includes('rate limit') ||
      rawDetail.includes('over_email_send_rate_limit') ||
      rawDetail.includes('too many')
    ) {
      return NextResponse.json(
        { ok: false, code: 'RATE_LIMITED', error: RATE_LIMIT_MESSAGE },
        { status: 429 }
      );
    }

    if (rawDetail.includes('already registered') || rawDetail.includes('already exists')) {
      return NextResponse.json(
        {
          ok: false,
          code: 'ACCOUNT_EXISTS',
          error: 'An account with this work email already exists. Please sign in or reset your password.',
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: 'SIGNUP_FAILED',
        error: 'Could not create your account right now. Please verify your details and try again.',
      },
      { status: 400 }
    );
  }

  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        code: 'ACCOUNT_EXISTS',
        error: 'An account with this work email already exists. Please sign in or reset your password.',
      },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      verificationMode: 'otp',
      otpLength: 6,
      maskedEmail: maskEmailAddress(email),
      deliveryProvider: smtpStatus.provider,
      cooldownSeconds: 30,
      message: "We've sent a 6-digit verification code to your email address.",
    },
    { status: 201 }
  );
}
