import { NextResponse, type NextRequest } from 'next/server';
import { ownerStep1Schema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import {
  createSupabaseAdminClient,
  isOwnerPublisherProfileComplete,
  normalizePortalRole,
} from '@promo/supabase/admin';
import { checkRateLimit, getClientIp, verifySameOriginRequest } from '@promo/supabase/security';

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Profile setup requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`owner-google-onboarding:ip:${ip}`, 10, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'Invalid business profile payload.' }, { status: 400 });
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
      { ok: false, code: 'AUTH_REQUIRED', error: 'Please sign in with Google first.' },
      { status: 401 }
    );
  }

  const [{ data: profileRow }, { data: pubRow }, { data: settingsRow }] = await Promise.all([
    admin.from('profiles').select('id, role, is_active, is_suspended').eq('id', user.id).maybeSingle(),
    admin
      .from('publisher_profiles')
      .select('id, organization_name, phone, city, account_status')
      .eq('user_id', user.id)
      .maybeSingle(),
    admin
      .from('platform_settings')
      .select('allow_owner_registration')
      .eq('id', 'global_settings')
      .maybeSingle(),
  ]);

  const role = normalizePortalRole(profileRow?.role);
  if (role === 'ADMIN' || profileRow?.is_suspended) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      { ok: false, error: 'Account is not permitted in the Business Owner portal.' },
      { status: 403 }
    );
  }

  if (isOwnerPublisherProfileComplete(pubRow)) {
    return NextResponse.json({ ok: true, alreadyComplete: true });
  }

  if (settingsRow && settingsRow.allow_owner_registration === false) {
    return NextResponse.json(
      {
        ok: false,
        error: 'New Business Owner registration is currently disabled by an administrator.',
      },
      { status: 403 }
    );
  }

  const verifiedEmail = user.email.trim().toLowerCase();
  const parsed = ownerStep1Schema.safeParse({
    ...(body as Record<string, unknown>),
    email: verifiedEmail,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || 'Please complete all required business details.',
      },
      { status: 400 }
    );
  }

  const s1 = parsed.data;
  const userMeta = (user.user_metadata ?? {}) as Record<string, unknown>;

  const authUpdate = await admin.auth.admin.updateUserById(user.id, {
    user_metadata: {
      ...userMeta,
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

  if (authUpdate.error) {
    return NextResponse.json(
      { ok: false, error: 'Could not update your account profile metadata.' },
      { status: 500 }
    );
  }

  const { error: profileErr } = await admin.from('profiles').upsert(
    {
      id: user.id,
      email: verifiedEmail,
      full_name: s1.fullName,
      display_name: s1.fullName.split(' ')[0] || s1.fullName,
      phone: s1.phone,
      city: s1.city,
      role: 'OWNER',
      is_active: true,
      is_suspended: false,
    },
    { onConflict: 'id' }
  );

  if (profileErr) {
    return NextResponse.json(
      { ok: false, error: 'Could not save user profile.' },
      { status: 500 }
    );
  }

  const { error: pubErr } = await admin.from('publisher_profiles').upsert(
    {
      user_id: user.id,
      full_name: s1.fullName,
      organization_name: s1.businessName,
      publisher_type: s1.businessType,
      address_line_1: s1.addressLine1,
      address_line_2: s1.addressLine2 || null,
      city: s1.city,
      state: s1.state,
      postal_code: s1.postalCode,
      country: s1.country,
      website_url: s1.websiteUrl || null,
      work_email: verifiedEmail,
      phone: s1.phone,
      verified: false,
      account_status: 'ACTIVE',
    },
    { onConflict: 'user_id' }
  );

  if (pubErr) {
    return NextResponse.json(
      { ok: false, error: 'Could not save business owner profile.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
