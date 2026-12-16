import { NextResponse } from 'next/server';
import { requirePortalApiContext } from '@promo/supabase/admin';

export async function GET() {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    ok: true,
    admin: {
      id: auth.context.profile.id,
      email: auth.context.profile.email,
      fullName: auth.context.profile.fullName,
      role: auth.context.profile.role,
    },
  });
}
