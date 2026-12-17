import { NextResponse, type NextRequest } from 'next/server';
import { ownerVerifyOtpSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { OWNER_OTP_MAX_ATTEMPTS, verifyOwnerOtpHash } from '@/lib/owner-otp';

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
        error: parsed.error.issues[0]?.message || 'Enter the 4-digit verification code.',
      },
      { status: 400 }
    );
  }

  const { email, otp } = parsed.data;

  const emailLimit = checkRateLimit(`owner-verify-otp:email:${email}`, 8, 10 * 60_000);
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

  const [{ data: existingProfile }, { data: existingPub }] = await Promise.all([
    admin.from('profiles').select('id, is_active, role').eq('email', email).maybeSingle(),
    admin.from('publisher_profiles').select('user_id, account_status').eq('work_email', email).maybeSingle(),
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

  const pendingUserId = existingProfile?.id ?? existingPub?.user_id ?? null;
  if (!pendingUserId) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_OTP',
        remainingAttempts: OWNER_OTP_MAX_ATTEMPTS - 1,
        error: 'Incorrect verification code',
      },
      { status: 400 }
    );
  }

  const { data: authLookup, error: authLookupErr } = await admin.auth.admin.getUserById(pendingUserId);
  const pendingUser = authLookup?.user;
  if (authLookupErr || !pendingUser) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EXPIRED_OTP',
        error: 'Your verification code has expired. Request a new code.',
      },
      { status: 400 }
    );
  }

  const appMeta = (pendingUser.app_metadata ?? {}) as Record<string, unknown>;
  const userMeta = (pendingUser.user_metadata ?? {}) as Record<string, unknown>;
  const storedHash = typeof appMeta.otp_hash === 'string' ? appMeta.otp_hash : '';
  const expiresAt = typeof appMeta.otp_expires_at === 'number' ? appMeta.otp_expires_at : 0;
  const attempts = typeof appMeta.otp_attempts === 'number' ? appMeta.otp_attempts : 0;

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

  const isMatch = verifyOwnerOtpHash(pendingUser.id, email, otp, storedHash);
  if (!isMatch) {
    const nextAttempts = attempts + 1;
    await admin.auth.admin.updateUserById(pendingUser.id, {
      app_metadata: {
        ...appMeta,
        otp_attempts: nextAttempts,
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

  // Confirm auth user, wipe single-use OTP hash, and stamp OTP_VERIFIED in trusted metadata
  const confirmUpdate = await admin.auth.admin.updateUserById(pendingUser.id, {
    email_confirm: true,
    user_metadata: {
      ...userMeta,
      registration_state: 'OTP_VERIFIED',
    },
    app_metadata: {
      ...appMeta,
      otp_hash: null,
      otp_expires_at: null,
      otp_attempts: 0,
    },
  });

  if (confirmUpdate.error) {
    return NextResponse.json(
      { ok: false, error: 'Could not finalize email verification. Please try again.' },
      { status: 500 }
    );
  }

  // Establish a genuine authenticated Supabase SSR session cookie for Step 3 password creation
  const linkRes = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });

  const hashedToken = linkRes.data?.properties?.hashed_token;
  if (linkRes.error || !hashedToken) {
    return NextResponse.json(
      { ok: false, error: 'Could not initialize verified registration session.' },
      { status: 500 }
    );
  }

  const sessionRes = await supabase.auth.verifyOtp({
    token_hash: hashedToken,
    type: 'magiclink',
  });

  if (sessionRes.error || !sessionRes.data?.user || sessionRes.data.user.id !== pendingUser.id) {
    return NextResponse.json(
      { ok: false, error: 'Verification session could not be established. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Email Verified Successfully',
  });
}
