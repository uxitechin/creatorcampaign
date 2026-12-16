import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['CREATOR']);
    if (guard) return guard;

    const settings = await request.json();
    const admin = createAdminClient();

    const { data, error } = await admin
      .from('creator_settings')
      .upsert(
        {
          creator_id: ctx!.creatorProfile!.id,
          ...settings,
        },
        { onConflict: 'creator_id' }
      )
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ settings: data });
  } catch (error) {
    console.error('Creator settings API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
