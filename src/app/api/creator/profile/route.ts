import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';
import { calculateProfileCompletion } from '@/lib/profile-completion';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['CREATOR']);
    if (guard) return guard;

    const data = await request.json();
    const admin = createAdminClient();

    const nextProfile = {
      full_name: data.full_name ?? ctx!.profile.full_name,
      display_name: data.display_name !== undefined ? data.display_name : ctx!.profile.display_name,
      city: data.city !== undefined ? data.city : ctx!.profile.city,
      bio: data.bio !== undefined ? data.bio : ctx!.profile.bio,
      phone: data.phone !== undefined ? data.phone : ctx!.profile.phone,
      avatar_url: data.avatar_url !== undefined ? data.avatar_url : ctx!.profile.avatar_url,
    };

    const { data: updatedUser, error: userErr } = await admin
      .from('profiles')
      .update(nextProfile)
      .eq('id', ctx!.userId)
      .select('*')
      .single();

    if (userErr) return NextResponse.json({ error: userErr.message }, { status: 400 });

    const nextCreator = {
      categories: data.categories ?? ctx!.creatorProfile!.categories,
      languages: data.languages ?? ctx!.creatorProfile!.languages,
      expected_price_min:
        data.expected_price_min !== undefined
          ? Number(data.expected_price_min)
          : ctx!.creatorProfile!.expected_price_min,
      expected_price_max:
        data.expected_price_max !== undefined
          ? Number(data.expected_price_max)
          : ctx!.creatorProfile!.expected_price_max,
      contact_preferences:
        data.contact_preferences ?? ctx!.creatorProfile!.contact_preferences,
    };

    const completion = calculateProfileCompletion(updatedUser, {
      ...ctx!.creatorProfile!,
      ...nextCreator,
    });

    const { data: updatedCreator, error: crErr } = await admin
      .from('creator_profiles')
      .update({
        ...nextCreator,
        profile_completion_percentage: completion,
      })
      .eq('id', ctx!.creatorProfile!.id)
      .select('*, social_accounts:creator_social_accounts(*)')
      .single();

    if (crErr) return NextResponse.json({ error: crErr.message }, { status: 400 });

    await admin.from('creator_activities').insert({
      creator_id: ctx!.creatorProfile!.id,
      type: 'PROFILE_UPDATED',
      title: 'Profile Updated',
      description: `Profile completion updated to ${completion}%.`,
      link_url: '/creator/profile',
    });

    return NextResponse.json({ profile: updatedUser, creatorProfile: updatedCreator });
  } catch (error) {
    console.error('Creator profile API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
