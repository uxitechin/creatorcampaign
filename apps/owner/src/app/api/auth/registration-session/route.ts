import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import { createSupabaseAdminClient } from '@promo/supabase/admin';

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'your email address';
  if (local.length <= 2) return `${local[0]}****@${domain}`;
  return `${local.slice(0, 2)}****@${domain}`;
}

/**
 * Allows Step 3 (Create Password) to survive browser refresh securely when the
 * user already verified their OTP in this HttpOnly Supabase Auth session.
 */
export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, verifiedPending: false });
  }

  const supabase = await createServerSupabaseClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json({ ok: true, verifiedPending: false });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email_confirmed_at) {
    return NextResponse.json({ ok: true, verifiedPending: false });
  }

  const [{ data: profileRow }, { data: pubRow }] = await Promise.all([
    admin.from('profiles').select('is_active, role').eq('id', user.id).maybeSingle(),
    admin.from('publisher_profiles').select('account_status').eq('user_id', user.id).maybeSingle(),
  ]);

  if (
    profileRow?.is_active === true ||
    profileRow?.role === 'ADMIN' ||
    profileRow?.role === 'SUPER_ADMIN' ||
    pubRow?.account_status === 'ACTIVE'
  ) {
    return NextResponse.json({ ok: true, verifiedPending: false });
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (meta.registration_state !== 'OTP_VERIFIED') {
    return NextResponse.json({ ok: true, verifiedPending: false });
  }

  return NextResponse.json({
    ok: true,
    verifiedPending: true,
    maskedEmail: maskEmailAddress(user.email ?? ''),
    step1: {
      fullName: String(meta.full_name ?? ''),
      businessName: String(meta.business_name ?? ''),
      businessType:
        meta.business_type === 'AGENCY' || meta.business_type === 'COORDINATOR'
          ? meta.business_type
          : 'BRAND',
      addressLine1: String(meta.address_line_1 ?? ''),
      addressLine2: String(meta.address_line_2 ?? ''),
      city: String(meta.city ?? ''),
      state: String(meta.state ?? ''),
      postalCode: String(meta.postal_code ?? ''),
      country: String(meta.country ?? 'India'),
      websiteUrl: String(meta.website_url ?? ''),
      email: String(user.email ?? ''),
      phone: String(meta.phone ?? ''),
    },
  });
}
