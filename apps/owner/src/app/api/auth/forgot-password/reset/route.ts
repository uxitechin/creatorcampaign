import { NextResponse, type NextRequest } from 'next/server';
import { ownerStep3PasswordSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient, normalizePortalRole } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Password update requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-forgot-reset:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownerStep3PasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: parsed.error.issues[0]?.message || 'Please enter a strong new password.',
      },
      { status: 400 }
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

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user || !user.email) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RESET_SESSION_REQUIRED',
        error: 'Verification session expired. Please request a fresh 4-digit reset code.',
      },
      { status: 401 }
    );
  }

  const [{ data: authLookup, error: authLookupErr }, { data: profileRow }] = await Promise.all([
    admin.auth.admin.getUserById(user.id),
    admin.from('profiles').select('role, is_active, is_suspended').eq('id', user.id).maybeSingle(),
  ]);

  const authUser = authLookup?.user;
  const appMeta = (authUser?.app_metadata ?? {}) as Record<string, unknown>;
  const verifiedExpiresAt =
    typeof appMeta.reset_otp_verified_expires_at === 'number'
      ? appMeta.reset_otp_verified_expires_at
      : 0;

  if (
    authLookupErr ||
    !authUser ||
    !verifiedExpiresAt ||
    Date.now() > verifiedExpiresAt
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RESET_SESSION_REQUIRED',
        error: 'Your password reset session expired. Request a new 4-digit code.',
      },
      { status: 401 }
    );
  }

  if (
    !profileRow ||
    profileRow.is_suspended ||
    profileRow.is_active === false ||
    normalizePortalRole(profileRow.role) !== 'OWNER'
  ) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      { ok: false, error: 'Account is deactivated or lacks Business Owner authorization.' },
      { status: 403 }
    );
  }

  const updateRes = await admin.auth.admin.updateUserById(user.id, {
    password: parsed.data.password,
    app_metadata: {
      ...appMeta,
      reset_otp_verified_at: null,
      reset_otp_verified_expires_at: null,
      reset_otp_hash: null,
      reset_otp_expires_at: null,
      reset_otp_attempts: 0,
    },
  });

  if (updateRes.error) {
    return NextResponse.json(
      { ok: false, error: updateRes.error.message || 'Could not update password. Please try again.' },
      { status: 400 }
    );
  }

  // Clear temporary recovery session so the owner signs in cleanly with the updated password
  await supabase.auth.signOut().catch(() => null);

  return NextResponse.json({
    ok: true,
    email: String(user.email).toLowerCase(),
    message: 'Password updated! Sign in with your new password.',
  });
}
