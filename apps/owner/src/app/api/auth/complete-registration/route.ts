import { NextResponse, type NextRequest } from 'next/server';
import { ownerStep1Schema, ownerStep3PasswordSchema } from '@promo/validations';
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
      { ok: false, error: 'Registration completion is unavailable while Supabase backend is disconnected.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-complete-reg:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid completion payload.' }, { status: 400 });
  }

  const pwParsed = ownerStep3PasswordSchema.safeParse(body);
  if (!pwParsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: pwParsed.error.issues[0]?.message || 'Please create a valid password.',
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

  // Strictly obtain verified Auth User ID from the server-side authenticated session
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user || !user.email_confirmed_at || !user.email) {
    return NextResponse.json(
      {
        ok: false,
        code: 'OTP_SESSION_REQUIRED',
        error: 'Email verification session expired or missing. Please verify your email OTP again.',
      },
      { status: 401 }
    );
  }

  // Never permit overwriting an already-finalized Owner or Admin account
  const [{ data: existingProfile }, { data: existingPub }] = await Promise.all([
    admin.from('profiles').select('is_active, role').eq('id', user.id).maybeSingle(),
    admin.from('publisher_profiles').select('account_status').eq('user_id', user.id).maybeSingle(),
  ]);

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (
    existingProfile?.is_active === true ||
    existingProfile?.role === 'ADMIN' ||
    existingProfile?.role === 'SUPER_ADMIN' ||
    existingPub?.account_status === 'ACTIVE' ||
    meta.registration_state !== 'OTP_VERIFIED'
  ) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      { ok: false, code: 'ACCOUNT_EXISTS', error: EXISTING_ACCOUNT_MESSAGE },
      { status: 409 }
    );
  }

  // Re-validate all Step 1 business, contact, and address fields from trusted metadata/body;
  // email is always anchored strictly to the verified session email.
  const mergedStep1Candidate = {
    fullName: body.fullName ?? meta.full_name ?? '',
    businessName: body.businessName ?? meta.business_name ?? '',
    businessType: body.businessType ?? meta.business_type ?? 'BRAND',
    addressLine1: body.addressLine1 ?? meta.address_line_1 ?? '',
    addressLine2: body.addressLine2 ?? meta.address_line_2 ?? '',
    city: body.city ?? meta.city ?? '',
    state: body.state ?? meta.state ?? '',
    postalCode: body.postalCode ?? meta.postal_code ?? '',
    country: body.country ?? meta.country ?? 'India',
    websiteUrl: body.websiteUrl ?? meta.website_url ?? '',
    email: user.email.toLowerCase(),
    phone: body.phone ?? meta.phone ?? '',
  };

  const step1Parsed = ownerStep1Schema.safeParse(mergedStep1Candidate);
  if (!step1Parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'STEP1_INVALID',
        error:
          step1Parsed.error.issues[0]?.message ||
          'Business profile details are incomplete. Please restart registration.',
      },
      { status: 400 }
    );
  }

  const s1 = step1Parsed.data;

  // Set password on the verified Supabase Auth session (never store password in profiles)
  const { error: updatePwError } = await supabase.auth.updateUser({
    password: pwParsed.data.password,
    data: {
      full_name: s1.fullName,
      business_name: s1.businessName,
      business_type: s1.businessType,
      address_line_1: s1.addressLine1,
      address_line_2: s1.addressLine2 || '',
      city: s1.city,
      state: s1.state,
      postal_code: s1.postalCode,
      country: s1.country,
      website_url: s1.websiteUrl || '',
      phone: s1.phone,
      registration_state: 'ACTIVE',
    },
  });

  if (updatePwError) {
    return NextResponse.json(
      {
        ok: false,
        code: 'PASSWORD_SETUP_FAILED',
        error: updatePwError.message || 'Could not save your account password. Please try a stronger password.',
      },
      { status: 400 }
    );
  }

  // Persist complete Owner profile atomically in PostgreSQL with trusted server OWNER role
  const { error: rpcError } = await admin.rpc('finalize_owner_registration_v2', {
    p_user_id: user.id,
    p_full_name: s1.fullName,
    p_business_name: s1.businessName,
    p_business_type: s1.businessType,
    p_address_line_1: s1.addressLine1,
    p_address_line_2: s1.addressLine2 || '',
    p_city: s1.city,
    p_state: s1.state,
    p_postal_code: s1.postalCode,
    p_country: s1.country,
    p_website_url: s1.websiteUrl || '',
    p_phone: s1.phone,
  });

  if (rpcError) {
    // Keep session available ONLY on profile persistence error? Even safer: leave registration_state OTP_VERIFIED on failure?
    // Since updateUser ran above, allow retrying finalize via authenticated session or clean recovery:
    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...meta,
        registration_state: 'OTP_VERIFIED',
      },
    });
    return NextResponse.json(
      {
        ok: false,
        code: 'PROFILE_PROVISIONING_FAILED',
        error: 'Password saved, but saving your business profile failed. Please click Create Owner Account to retry.',
      },
      { status: 500 }
    );
  }

  // Sign out cleanly so the user explicitly logs in with Email + newly created Password on /owner/login
  await supabase.auth.signOut().catch(() => null);

  return NextResponse.json({
    ok: true,
    message: 'Your Business Account Has Been Created!',
  });
}
