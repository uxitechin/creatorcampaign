import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['CREATOR']);
    if (guard) return guard;

    const { campaignId } = await request.json();
    const admin = createAdminClient();
    const creatorId = ctx!.creatorProfile!.id;

    const { data: existing } = await admin
      .from('saved_campaigns')
      .select('id')
      .eq('creator_id', creatorId)
      .eq('campaign_id', campaignId)
      .maybeSingle();

    if (existing) {
      await admin.from('saved_campaigns').delete().eq('id', existing.id);
      return NextResponse.json({ saved: false });
    }

    await admin.from('saved_campaigns').insert({
      creator_id: creatorId,
      campaign_id: campaignId,
    });

    const { data: camp } = await admin
      .from('campaigns')
      .select('title')
      .eq('id', campaignId)
      .maybeSingle();

    await admin.from('creator_activities').insert({
      creator_id: creatorId,
      type: 'CAMPAIGN_SAVED',
      title: 'Saved Campaign',
      description: `Bookmarked "${camp?.title || 'Campaign'}" to review later.`,
      link_url: `/campaigns/${campaignId}`,
    });

    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error('Saved campaigns API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
