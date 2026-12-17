import { NextResponse, type NextRequest } from 'next/server';
import { ownerRegisterSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';
import { getSmtpConfigurationStatus } from '@promo/supabase/smtp';

const RATE_LIMIT_MESSAGE = 'Registration emails are temporarily limited. Please try again later.';

function resolveRequestOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return request.nextUrl.origin;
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
  const ipLimit = checkRateLimit(`owner-register:ip:${ip}`, 6, 10 * 60_000);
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

  const email = parsed.data.email.trim().toLowerCase();

  const emailLimit = checkRateLimit(`owner-register:email:${email}`, 2, 15 * 60_000);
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

  // Parallelize global settings check & existing profile check before invoking Auth email delivery
  const [settingsResult, existingProfileResult] = await Promise.all([
    (admin ?? supabase)
      .from('platform_settings')
      .select('allow_owner_registration')
      .eq('id', 'global_settings')
      .maybeSingle(),
    admin
      ? admin.from('profiles').select('id').eq('email', email).maybeSingle()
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

  if (existingProfileResult.data) {
    return NextResponse.json(
      {
        ok: false,
        code: 'ACCOUNT_EXISTS',
        error: 'An account with this work email already exists. Please sign in or reset your password.',
      },
      { status: 409 }
    );
  }

  const origin = resolveRequestOrigin(request);
  const { data, error } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      data: {
        full_name: parsed.data.fullName.trim(),
        business_name: parsed.data.businessName.trim(),
        business_type: parsed.data.businessType,
        phone: parsed.data.phone.trim(),
        city: parsed.data.city.trim(),
      },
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

  // Supabase returns empty identities when an unconfirmed Auth user with that email already exists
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

  const smtpStatus = getSmtpConfigurationStatus();

  return NextResponse.json(
    {
      ok: true,
      requiresEmailConfirmation: !data.session,
      smtpConfigured: smtpStatus.configured,
      message: data.session
        ? 'Business Owner account created! Opening your dashboard...'
        : 'Verification email sent! Please confirm your email address to activate your Owner account.',
    },
    { status: 201 }
  );
}
