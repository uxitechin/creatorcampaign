import { NextResponse, type NextRequest } from 'next/server';
import { ownerLoginSchema } from '@promo/validations';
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
      { ok: false, error: 'Owner authentication requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`owner-login:ip:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many login attempts. Please wait a moment before trying again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ownerLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Enter valid email and password.' },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Authentication client unavailable.' }, { status: 503 });
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.trim().toLowerCase(),
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const msg = error?.message?.toLowerCase().includes('email not confirmed')
      ? 'Please confirm your email address using the verification link before signing in.'
      : 'Invalid email or password.';
    return NextResponse.json({ ok: false, error: msg }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const lookupDb = admin ?? supabase;

  const [profileResult, publisherResult] = await Promise.all([
    lookupDb
      .from('profiles')
      .select('id, email, full_name, role, is_active, is_suspended')
      .eq('id', data.user.id)
      .maybeSingle(),
    lookupDb
      .from('publisher_profiles')
      .select('id, organization_name')
      .eq('user_id', data.user.id)
      .maybeSingle(),
  ]);

  const profileRow = profileResult.data;
  const pubRow = publisherResult.data;
  const normalizedRole = normalizePortalRole(profileRow?.role);

  if (
    profileResult.error ||
    !profileRow ||
    !pubRow ||
    profileRow.is_suspended ||
    profileRow.is_active === false ||
    normalizedRole !== 'OWNER'
  ) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      { ok: false, error: 'Account is deactivated or lacks Business Owner authorization.' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    owner: {
      id: String(pubRow.id),
      userId: String(profileRow.id),
      email: String(profileRow.email ?? data.user.email ?? ''),
      fullName: String(profileRow.full_name ?? ''),
      businessName: String(pubRow.organization_name ?? ''),
    },
  });
}
