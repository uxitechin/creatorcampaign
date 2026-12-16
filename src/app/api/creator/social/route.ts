import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';
import { calculateProfileCompletion } from '@/lib/profile-completion';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['CREATOR']);
    if (guard) return guard;

    const body = await request.json();
    const admin = createAdminClient();
    const { action } = body;
    const creatorId = ctx!.creatorProfile!.id;

    if (action === 'add') {
      const { platform, handle, profileUrl, followers, reach } = body;
      const cleanHandle = handle.startsWith('@') || platform === 'YOUTUBE' ? handle : `@${handle}`;

      const { data: acc, error } = await admin
        .from('creator_social_accounts')
        .upsert(
          {
            creator_id: creatorId,
            platform,
            handle: cleanHandle,
            profile_url: profileUrl,
            current_followers: platform === 'INSTAGRAM' ? Number(followers) : 0,
            current_subscribers: platform === 'YOUTUBE' ? Number(followers) : 0,
            avg_reach: Number(reach || 0),
            last_updated_at: new Date().toISOString(),
          },
          { onConflict: 'creator_id,platform' }
        )
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await admin.from('follower_history').insert({
        social_account_id: acc.id,
        follower_count: platform === 'INSTAGRAM' ? Number(followers) : 0,
        subscriber_count: platform === 'YOUTUBE' ? Number(followers) : 0,
        reach_count: Number(reach || 0),
      });

      const { data: allAccounts } = await admin
        .from('creator_social_accounts')
        .select('*')
        .eq('creator_id', creatorId);

      const completion = calculateProfileCompletion(ctx!.profile, {
        ...ctx!.creatorProfile!,
        social_accounts: allAccounts || [],
      });

      await admin
        .from('creator_profiles')
        .update({ profile_completion_percentage: completion })
        .eq('id', creatorId);

      await admin.from('creator_activities').insert({
        creator_id: creatorId,
        type: 'STATS_UPDATED',
        title: `Connected ${platform}`,
        description: `Added ${cleanHandle} with ${Number(followers).toLocaleString()} reported followers/subscribers.`,
        link_url: '/creator/profile',
      });

      return NextResponse.json({ account: acc, completion });
    }

    if (action === 'remove') {
      const { accountId } = body;
      await admin
        .from('creator_social_accounts')
        .delete()
        .eq('id', accountId)
        .eq('creator_id', creatorId);

      const { data: allAccounts } = await admin
        .from('creator_social_accounts')
        .select('*')
        .eq('creator_id', creatorId);

      const completion = calculateProfileCompletion(ctx!.profile, {
        ...ctx!.creatorProfile!,
        social_accounts: allAccounts || [],
      });

      await admin
        .from('creator_profiles')
        .update({ profile_completion_percentage: completion })
        .eq('id', creatorId);

      return NextResponse.json({ completion });
    }

    if (action === 'update_stats') {
      const { platform, count, reach, screenshotUrl } = body;
      const { data: existing } = await admin
        .from('creator_social_accounts')
        .select('*')
        .eq('creator_id', creatorId)
        .eq('platform', platform)
        .maybeSingle();

      if (!existing) return NextResponse.json({ error: 'Social account not found.' }, { status: 404 });

      const prevCount = platform === 'INSTAGRAM' ? existing.current_followers : existing.current_subscribers;
      const diff = Number(count) - prevCount;

      const { data: updated, error } = await admin
        .from('creator_social_accounts')
        .update({
          current_followers: platform === 'INSTAGRAM' ? Number(count) : existing.current_followers,
          current_subscribers: platform === 'YOUTUBE' ? Number(count) : existing.current_subscribers,
          avg_reach: Number(reach || existing.avg_reach),
          verification_screenshot_url: screenshotUrl || existing.verification_screenshot_url,
          last_updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await admin.from('follower_history').insert({
        social_account_id: existing.id,
        follower_count: platform === 'INSTAGRAM' ? Number(count) : existing.current_followers,
        subscriber_count: platform === 'YOUTUBE' ? Number(count) : existing.current_subscribers,
        reach_count: Number(reach || existing.avg_reach),
        screenshot_url: screenshotUrl || null,
      });

      await admin.from('creator_activities').insert({
        creator_id: creatorId,
        type: 'STATS_UPDATED',
        title: `${platform} Statistics Updated`,
        description: `Reported followers updated to ${Number(count).toLocaleString()} (${diff >= 0 ? `+${diff.toLocaleString()}` : diff.toLocaleString()} change).`,
        link_url: '/creator/profile',
      });

      return NextResponse.json({ account: updated });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Creator social API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
