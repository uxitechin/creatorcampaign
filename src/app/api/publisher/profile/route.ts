import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['PUBLISHER']);
    if (guard) return guard;

    const data = await request.json();
    const admin = createAdminClient();

    if (data.full_name !== undefined || data.city !== undefined) {
      await admin
        .from('profiles')
        .update({
          full_name: data.full_name ?? ctx!.profile.full_name,
          city: data.city !== undefined ? data.city : ctx!.profile.city,
        })
        .eq('id', ctx!.userId);
    }

    const pubFields: Record<string, unknown> = {};
    for (const key of [
      'organization_name',
      'publisher_type',
      'website_url',
      'city',
      'state',
      'country',
      'phone',
      'industry',
      'services',
      'represented_brands',
      'description',
    ]) {
      if (data[key] !== undefined) pubFields[key] = data[key];
    }

    const { data: updatedPub, error } = await admin
      .from('publisher_profiles')
      .update(pubFields)
      .eq('id', ctx!.publisherProfile!.id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ publisherProfile: updatedPub });
  } catch (error) {
    console.error('Publisher profile API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
