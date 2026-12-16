import { NextResponse } from 'next/server';
import { requirePortalApiContext } from '@promo/supabase/admin';

export async function POST() {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  const { supabase, profile } = auth.context;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', profile.id)
    .eq('is_read', false);

  if (error) {
    return NextResponse.json({ ok: false, error: 'Could not mark notifications read.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
