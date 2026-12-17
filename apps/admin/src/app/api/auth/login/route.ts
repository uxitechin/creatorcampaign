import { NextResponse, type NextRequest } from 'next/server';
import { adminLoginSchema } from '@promo/validations';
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
      { ok: false, error: 'Admin authentication requires connected Supabase credentials.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:ip:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many login attempts. Please wait a moment before trying again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Enter valid administrator credentials.' },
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
    return NextResponse.json(
      { ok: false, error: 'Invalid administrator credentials.' },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  const lookupDb = admin ?? supabase;

  const { data: profileRow, error: profileError } = await lookupDb
    .from('profiles')
    .select('id, email, full_name, role, is_active, is_suspended')
    .eq('id', data.user.id)
    .maybeSingle();

  const normalizedRole = normalizePortalRole(profileRow?.role);
  if (
    profileError ||
    !profileRow ||
    profileRow.is_suspended ||
    profileRow.is_active === false ||
    normalizedRole !== 'ADMIN'
  ) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.json(
      { ok: false, error: 'Access denied: Administrator role required.' },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    admin: {
      id: String(profileRow.id),
      email: String(profileRow.email ?? data.user.email ?? ''),
      fullName: String(profileRow.full_name ?? ''),
      role: 'ADMIN' as const,
    },
  });
}
