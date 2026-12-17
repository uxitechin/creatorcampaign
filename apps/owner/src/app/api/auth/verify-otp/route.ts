import { NextResponse, type NextRequest } from 'next/server';
import { ownerVerifyOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';

const EXISTING_ACCOUNT_MESSAGE =
  'This email is already registered. Please sign in or use password recovery.';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'OTP verification is unavailable while Supabase backend is disconnected.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-verify-otp:ip:${ip}`, 18, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        remainingAttempts: 0,
        error: 'Too many verification attempts. Please wait before trying again.',
      },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownerVerifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: parsed.error.issues[0]?.message || 'Enter a valid verification code.',
      },
      { status: 400 }
    );
  }

  const { email, otp } = parsed.data;

  const emailLimit = checkRateLimit(`owner-verify-otp:email:${email}`, 5, 10 * 60_000);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        remainingAttempts: 0,
        error: 'Too many failed verification attempts. Request a new code and try again later.',
      },
      { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds) } }
    );
  }

  const supabase = await createServerSupabaseClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      { ok: false, error: 'Authentication service unavailable.' },
      { status: 503 }
    );
  }

  // Ensure email is not an already-active registered account before verifying OTP
  const [{ data: existingProfile }, { data: existingPub }] = await Promise.all([
    admin.from('profiles').select('id, is_active, role').eq('email', email).maybeSingle(),
    admin.from('publisher_profiles').select('account_status').eq('work_email', email).maybeSingle(),
  ]);

  if (
    existingProfile?.is_active === true ||
    existingProfile?.role === 'ADMIN' ||
    existingProfile?.role === 'SUPER_ADMIN' ||
    existingPub?.account_status === 'ACTIVE'
  ) {
    return NextResponse.json(
      { ok: false, code: 'ACCOUNT_EXISTS', error: EXISTING_ACCOUNT_MESSAGE },
      { status: 409 }
    );
  }

  let otpIssuedAtMs: number | null = null;
  if (existingProfile?.id) {
    const { data: pendingAuth } = await admin.auth.admin.getUserById(existingProfile.id);
    const rawIssued = pendingAuth?.user?.user_metadata?.otp_issued_at;
    if (typeof rawIssued === 'number' && Number.isFinite(rawIssued)) {
      otpIssuedAtMs = rawIssued;
    }
  }

  let verifyResult = await supabase.auth.verifyOtp({
    email,
    token: otp,
    type: 'email',
  });

  if (verifyResult.error || !verifyResult.data?.user) {
    const signupFallback = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'signup',
    });
    if (!signupFallback.error && signupFallback.data?.user) {
      verifyResult = signupFallback;
    }
  }

  if (verifyResult.error || !verifyResult.data?.user) {
    const detail = `${verifyResult.error?.code ?? ''} ${verifyResult.error?.message ?? ''}`.toLowerCase();
    if (verifyResult.error?.status === 429 || detail.includes('rate limit') || detail.includes('too many')) {
      return NextResponse.json(
        {
          ok: false,
          code: 'RATE_LIMITED',
          remainingAttempts: 0,
          error: 'Too many verification attempts. Please try again later.',
        },
        { status: 429 }
      );
    }

    // Distinguish actual expired OTP window (default Supabase OTP validity 3600s) vs incorrect code
    const isExpiredByAge =
      otpIssuedAtMs !== null && Date.now() - otpIssuedAtMs > 55 * 60 * 1000;
    const isExpired =
      isExpiredByAge ||
      (detail.includes('expired') && !detail.includes('is invalid'));
    return NextResponse.json(
      {
        ok: false,
        code: isExpired ? 'EXPIRED_OTP' : 'INVALID_OTP',
        remainingAttempts: emailLimit.remaining,
        error: isExpired
          ? 'Your verification code has expired. Request a new code.'
          : 'Incorrect verification code',
      },
      { status: 400 }
    );
  }

  // Re-verify confirmed auth status & pending registration state server-side
  const { data: authLookup, error: authLookupError } = await admin.auth.admin.getUserById(
    verifyResult.data.user.id
  );
  const confirmedUser = authLookup?.user;
  if (authLookupError || !confirmedUser || !confirmedUser.email_confirmed_at) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_NOT_CONFIRMED',
        error: 'Email verification could not be confirmed. Request a new code.',
      },
      { status: 403 }
    );
  }

  // Stamp verified pending state inside trusted user_metadata while preserving active SSR session for Step 3 password setup
  const currentMeta = (confirmedUser.user_metadata ?? {}) as Record<string, unknown>;
  await admin.auth.admin.updateUserById(confirmedUser.id, {
    user_metadata: {
      ...currentMeta,
      registration_state: 'OTP_VERIFIED',
    },
  });

  return NextResponse.json({
    ok: true,
    message: 'Email Verified Successfully',
  });
}
