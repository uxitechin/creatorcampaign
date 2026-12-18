import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@promo/supabase/server';
import {
  createSupabaseAdminClient,
  isOwnerPublisherProfileComplete,
  normalizePortalRole,
} from '@promo/supabase/admin';

function getSafeRedirectPath(candidate: string | null, fallback = '/dashboard'): string {
  if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//')) {
    return fallback;
  }
  return candidate;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const oauthError = searchParams.get('error');
  const next = getSafeRedirectPath(searchParams.get('next'), '/dashboard');

  if (oauthError) {
    const desc = searchParams.get('error_description') || 'Google sign-in was cancelled or failed.';
    const url = new URL('/owner/login', origin);
    url.searchParams.set('error', 'oauth');
    url.searchParams.set('message', desc);
    return NextResponse.redirect(url);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/owner/login?error=oauth`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/owner/login`);
  }

  const { data: exchangeData, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
  const user = exchangeData?.user;

  if (exchangeErr || !user) {
    const url = new URL('/owner/login', origin);
    url.searchParams.set('error', 'oauth');
    url.searchParams.set('message', exchangeErr?.message || 'Could not complete Google sign-in.');
    return NextResponse.redirect(url);
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const [{ data: profileRow }, { data: pubRow }, { data: settingsRow }] = await Promise.all([
    admin
      .from('profiles')
      .select('id, role, is_active, is_suspended')
      .eq('id', user.id)
      .maybeSingle(),
    admin
      .from('publisher_profiles')
      .select('id, organization_name, phone, city, address_line_1, account_status')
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
    return NextResponse.redirect(`${origin}/owner/login?error=unauthorized`);
  }

  if (isOwnerPublisherProfileComplete(pubRow)) {
    if (profileRow && profileRow.is_active === false) {
      await supabase.auth.signOut().catch(() => null);
      return NextResponse.redirect(`${origin}/owner/login?error=unauthorized`);
    }
    return NextResponse.redirect(`${origin}${next}`);
  }

  // Brand-new or incomplete Google Owner account: require Business Owner details before entering Dashboard
  if (settingsRow && settingsRow.allow_owner_registration === false) {
    await supabase.auth.signOut().catch(() => null);
    return NextResponse.redirect(`${origin}/owner/login?error=registration_disabled`);
  }

  // Ensure incomplete profile cannot slip past PENDING_VERIFICATION until user completes onboarding
  if (pubRow && pubRow.account_status === 'ACTIVE') {
    await admin
      .from('publisher_profiles')
      .update({ account_status: 'PENDING_VERIFICATION' })
      .eq('id', pubRow.id);
  }

  return NextResponse.redirect(`${origin}/owner/onboarding`);
}
