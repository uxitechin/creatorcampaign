import { NextResponse } from 'next/server';
import { ownerProfileUpdateSchema } from '@promo/validations';
import { requirePortalApiContext } from '@promo/supabase/admin';

export async function GET() {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  const { profile, publisherProfile } = auth.context;
  return NextResponse.json({
    ok: true,
    owner: {
      id: publisherProfile!.id,
      userId: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      businessName: publisherProfile!.organizationName,
      businessType: publisherProfile!.publisherType,
      phone: publisherProfile!.phone || profile.phone,
      city: publisherProfile!.city || profile.city,
      websiteUrl: publisherProfile!.websiteUrl || '',
      description: publisherProfile!.description || '',
      isActive: profile.isActive,
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = ownerProfileUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid profile settings.',
        },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const { supabase, profile, publisherProfile } = auth.context;

    const [{ error: profileErr }, { error: pubErr }] = await Promise.all([
      supabase
        .from('profiles')
        .update({
          full_name: v.fullName,
          display_name: v.fullName.split(' ')[0] || v.fullName,
          phone: v.phone,
          city: v.city,
        })
        .eq('id', profile.id),
      supabase
        .from('publisher_profiles')
        .update({
          organization_name: v.businessName,
          publisher_type: v.businessType,
          phone: v.phone,
          city: v.city,
          website_url: v.websiteUrl || null,
          description: v.description || '',
        })
        .eq('id', publisherProfile!.id),
    ]);

    if (profileErr || pubErr) {
      return NextResponse.json(
        { ok: false, error: 'Failed to save profile settings.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
