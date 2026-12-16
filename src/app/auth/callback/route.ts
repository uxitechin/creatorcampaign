import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const requestedRole = searchParams.get('role');
  const next = searchParams.get('next');

  type CallbackUser = {
    id: string;
    email?: string;
    created_at?: string;
    user_metadata?: Record<string, string>;
  };

  const supabase = await createClient();
  let authUser: CallbackUser | null = null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      authUser = data.user as unknown as CallbackUser;
    }
  } else if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error && data.user) {
      authUser = data.user as unknown as CallbackUser;
    }
  }

  if (authUser) {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .maybeSingle();

    const isFreshSignup =
      authUser.created_at &&
      Date.now() - new Date(authUser.created_at).getTime() < 2 * 60 * 1000;

    let finalRole: string = profile?.role || 'CREATOR';

    // If a brand-new OAuth user signed up via Publisher portal, provision Publisher profile cleanly
    if (profile && requestedRole === 'PUBLISHER' && profile.role === 'CREATOR' && isFreshSignup) {
      const { data: hasPub } = await admin
        .from('publisher_profiles')
        .select('id')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (!hasPub) {
        const fullName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          'Publisher';

        await admin.from('profiles').update({ role: 'PUBLISHER' }).eq('id', authUser.id);
        await admin.from('creator_profiles').delete().eq('user_id', authUser.id);
        await admin.from('publisher_profiles').insert({
          user_id: authUser.id,
          organization_name: `${fullName} Studio`,
          publisher_type: 'BRAND',
        });
        await admin.from('notifications').insert({
          user_id: authUser.id,
          title: 'Welcome to Brand & Agency Workspace!',
          message: 'Your publisher workspace is ready. Launch your first campaign and review creator applications.',
          link_url: '/publisher/dashboard',
        });
        finalRole = 'PUBLISHER';
      }
    }

    const roleHome =
      finalRole === 'SUPER_ADMIN'
        ? '/admin/dashboard'
        : finalRole === 'PUBLISHER'
        ? '/publisher/dashboard'
        : '/creator/dashboard';

    // Prevent redirecting to wrong portal if an existing user signed in with Google from the other portal
    const safeNext =
      next &&
      ((finalRole === 'CREATOR' && next.startsWith('/creator')) ||
        (finalRole === 'PUBLISHER' && next.startsWith('/publisher')) ||
        finalRole === 'SUPER_ADMIN')
        ? next
        : roleHome;

    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const fallbackLogin = requestedRole === 'PUBLISHER' ? '/publisher/login' : '/creator/login';
  return NextResponse.redirect(`${origin}${fallbackLogin}?error=auth_callback_failed`);
}
