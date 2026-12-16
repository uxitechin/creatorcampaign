import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const body = await request.json();
    const admin = createAdminClient();
    const { action } = body;

    if (action === 'invite') {
      const guard = requireRole(ctx, ['PUBLISHER']);
      if (guard) return guard;

      const { campaignId, creatorId } = body;
      const { data: camp } = await admin
        .from('campaigns')
        .select('id, title, publisher_id')
        .eq('id', campaignId)
        .eq('publisher_id', ctx!.publisherProfile!.id)
        .maybeSingle();

      if (!camp) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });

      const { data: inv, error } = await admin
        .from('campaign_invitations')
        .upsert(
          {
            campaign_id: campaignId,
            creator_id: creatorId,
            invited_by: ctx!.publisherProfile!.id,
            status: 'INVITED',
          },
          { onConflict: 'campaign_id,creator_id' }
        )
        .select('*, campaign:campaigns(*)')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      const { data: targetCreator } = await admin
        .from('creator_profiles')
        .select('user_id')
        .eq('id', creatorId)
        .maybeSingle();

      if (targetCreator?.user_id) {
        await admin.from('notifications').insert({
          user_id: targetCreator.user_id,
          title: 'Campaign Invitation Received',
          message: `${ctx!.publisherProfile!.organization_name} invited you to collaborate on "${camp.title}".`,
          link_url: `/campaigns/${campaignId}`,
        });
      }

      return NextResponse.json({ invitation: inv });
    }

    if (action === 'update_status') {
      const guard = requireRole(ctx, ['CREATOR', 'PUBLISHER', 'SUPER_ADMIN']);
      if (guard) return guard;

      const { invitationId, status } = body;
      const { data, error } = await admin
        .from('campaign_invitations')
        .update({ status, responded_at: new Date().toISOString() })
        .eq('id', invitationId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ invitation: data });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Invitations API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
