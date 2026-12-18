import { NextResponse, type NextRequest } from 'next/server';
import { ownerVerifyOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { OWNER_OTP_MAX_ATTEMPTS, OWNER_OTP_TTL_MS, verifyOwnerOtpHash } from '@/lib/owner-otp';
import { lookupActiveOwnerForReset } from '@/lib/forgot-password-server';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'OTP verification requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-forgot-verify:ip:${ip}`, 18, 10 * 60_000);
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
        error: parsed.error.issues[0]?.message || 'Enter the 4-digit verification code.',
      },
      { status: 400 }
    );
  }

  const { email, otp } = parsed.data;

  const emailLimit = checkRateLimit(`owner-forgot-verify:email:${email}`, 8, 10 * 60_000);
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

  const lookup = await lookupActiveOwnerForReset(admin, email);
  if (!lookup.ok) {
    return NextResponse.json(
      { ok: false, code: lookup.code, error: lookup.error },
      { status: lookup.status }
    );
  }

  const appMeta = (lookup.user.app_metadata ?? {}) as Record<string, unknown>;
  const storedHash = typeof appMeta.reset_otp_hash === 'string' ? appMeta.reset_otp_hash : '';
  const expiresAt =
    typeof appMeta.reset_otp_expires_at === 'number' ? appMeta.reset_otp_expires_at : 0;
  const attempts =
    typeof appMeta.reset_otp_attempts === 'number' ? appMeta.reset_otp_attempts : 0;

  if (!storedHash || !expiresAt || Date.now() > expiresAt) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EXPIRED_OTP',
        remainingAttempts: 0,
        error: 'Your verification code has expired. Request a new code.',
      },
      { status: 400 }
    );
  }

  if (attempts >= OWNER_OTP_MAX_ATTEMPTS) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        remainingAttempts: 0,
        error: 'Too many failed verification attempts. Request a new 4-digit code.',
      },
      { status: 429 }
    );
  }

  const isMatch = verifyOwnerOtpHash(lookup.user.id, lookup.email, otp, storedHash, 'reset');
  if (!isMatch) {
    const nextAttempts = attempts + 1;
    await admin.auth.admin.updateUserById(lookup.user.id, {
      app_metadata: {
        ...appMeta,
        reset_otp_attempts: nextAttempts,
      },
    });
    const remaining = Math.max(0, OWNER_OTP_MAX_ATTEMPTS - nextAttempts);
    return NextResponse.json(
      {
        ok: false,
        code: remaining === 0 ? 'RATE_LIMITED' : 'INVALID_OTP',
        remainingAttempts: remaining,
        error:
          remaining === 0
            ? 'Maximum attempts reached. Please request a new 4-digit code.'
            : 'Incorrect verification code',
      },
      { status: remaining === 0 ? 429 : 400 }
    );
  }

  const now = Date.now();
  const clearMeta = await admin.auth.admin.updateUserById(lookup.user.id, {
    app_metadata: {
      ...appMeta,
      reset_otp_hash: null,
      reset_otp_expires_at: null,
      reset_otp_attempts: 0,
      reset_otp_verified_at: now,
      reset_otp_verified_expires_at: now + OWNER_OTP_TTL_MS,
    },
  });

  if (clearMeta.error) {
    return NextResponse.json(
      { ok: false, error: 'Could not finalize reset verification. Please try again.' },
      { status: 500 }
    );
  }

  const linkRes = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: lookup.email,
  });

  const hashedToken = linkRes.data?.properties?.hashed_token;
  if (linkRes.error || !hashedToken) {
    return NextResponse.json(
      { ok: false, error: 'Could not initialize password recovery session.' },
      { status: 500 }
    );
  }

  const sessionRes = await supabase.auth.verifyOtp({
    token_hash: hashedToken,
    type: 'magiclink',
  });

  if (sessionRes.error || !sessionRes.data?.user || sessionRes.data.user.id !== lookup.user.id) {
    return NextResponse.json(
      { ok: false, error: 'Recovery session could not be established. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Code Verified Successfully',
  });
}
