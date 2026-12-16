import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    if (!ctx) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const body = await request.json();
    const admin = createAdminClient();

    if (body.all) {
      await admin
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', ctx.userId);
    } else if (body.id) {
      await admin
        .from('notifications')
        .update({ is_read: true })
        .eq('id', body.id)
        .eq('user_id', ctx.userId);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Notifications API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
