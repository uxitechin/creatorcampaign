import { NextResponse } from 'next/server';
import { createClient } from './server';
import { createAdminClient } from './admin';
import type { Profile, CreatorProfile, PublisherProfile, UserRole } from '@/types';

export interface AuthContext {
  userId: string;
  profile: Profile;
  creatorProfile: CreatorProfile | null;
  publisherProfile: PublisherProfile | null;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile) return null;

  const typedProfile = profile as unknown as Profile;

  let creatorProfile: CreatorProfile | null = null;
  let publisherProfile: PublisherProfile | null = null;

  if (typedProfile.role === 'CREATOR') {
    const { data: cp } = await admin
      .from('creator_profiles')
      .select('*, social_accounts:creator_social_accounts(*)')
      .eq('user_id', user.id)
      .maybeSingle();
    creatorProfile = (cp as unknown as CreatorProfile) || null;
  } else if (typedProfile.role === 'PUBLISHER') {
    const { data: pp } = await admin
      .from('publisher_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    publisherProfile = (pp as unknown as PublisherProfile) || null;
  }

  return {
    userId: user.id,
    profile: typedProfile,
    creatorProfile,
    publisherProfile,
  };
}

export function requireRole(
  ctx: AuthContext | null,
  allowedRoles: UserRole[]
): NextResponse | null {
  if (!ctx) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (ctx.profile.is_suspended || !ctx.profile.is_active) {
    return NextResponse.json({ error: 'Account is suspended or inactive.' }, { status: 403 });
  }
  if (!allowedRoles.includes(ctx.profile.role)) {
    return NextResponse.json({ error: 'Insufficient permissions for this action.' }, { status: 403 });
  }
  return null;
}
