import { NextResponse, type NextRequest } from 'next/server';
import { ownerVerifyOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';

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
  const ipLimit = checkRateLimit(`owner-verify-otp:ip:${ip}`, 15, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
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

  const emailLimit = checkRateLimit(`owner-verify-otp:email:${email}`, 6, 10 * 60_000);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Too many failed verification attempts. Please request a new OTP and try again.',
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

  // Verify natively via Supabase Auth (try signup first, then email OTP if generated via resend)
  let verifyResult = await supabase.auth.verifyOtp({
    email,
    token: otp,
    type: 'signup',
  });

  if (verifyResult.error || !verifyResult.data?.user) {
    const fallbackResult = await supabase.auth.verifyOtp({
      email,
      token: otp,
      type: 'email',
    });
    if (!fallbackResult.error && fallbackResult.data?.user) {
      verifyResult = fallbackResult;
    }
  }

  if (verifyResult.error || !verifyResult.data?.user) {
    const detail = `${verifyResult.error?.code ?? ''} ${verifyResult.error?.message ?? ''}`.toLowerCase();
    if (verifyResult.error?.status === 429 || detail.includes('rate limit') || detail.includes('too many')) {
      return NextResponse.json(
        {
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Too many verification attempts. Please try again later.',
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_OR_EXPIRED_OTP',
        error: 'Invalid or expired verification code. Please check your code or request a new OTP.',
      },
      { status: 400 }
    );
  }

  // Confirm user verification directly from trusted Auth Admin API
  const { data: verifiedUserLookup, error: authLookupError } = await admin.auth.admin.getUserById(
    verifyResult.data.user.id
  );
  const confirmedUser = verifiedUserLookup?.user;

  if (authLookupError || !confirmedUser || !confirmedUser.email_confirmed_at) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_NOT_CONFIRMED',
        error: 'Email verification could not be confirmed. Please request a fresh OTP.',
      },
      { status: 403 }
    );
  }

  const meta = (confirmedUser.user_metadata ?? {}) as Record<string, unknown>;
  const { error: finalizeError } = await admin.rpc('finalize_owner_registration', {
    p_user_id: confirmedUser.id,
    p_full_name: String(meta.full_name ?? ''),
    p_business_name: String(meta.business_name ?? ''),
    p_business_type: String(meta.business_type ?? 'BRAND'),
    p_city: String(meta.city ?? ''),
    p_phone: String(meta.phone ?? ''),
  });

  if (finalizeError) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      {
        ok: false,
        code: 'PROFILE_PROVISIONING_FAILED',
        error: 'Email verified, but saving your Business Owner profile failed. Please contact support or try verifying again.',
      },
      { status: 500 }
    );
  }

  // End temporary OTP session so the Owner logs in cleanly with their registered Email + Password
  await supabase.auth.signOut().catch(() => null);

  return NextResponse.json({
    ok: true,
    message: 'Your Business Owner account has been created successfully.',
  });
}
