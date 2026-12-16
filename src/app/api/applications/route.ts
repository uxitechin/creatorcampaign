import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const body = await request.json();
    const admin = createAdminClient();
    const { action } = body;

    if (action === 'apply') {
      const guard = requireRole(ctx, ['CREATOR']);
      if (guard) return guard;
      if (!ctx!.creatorProfile) {
        return NextResponse.json({ error: 'Creator profile not found.' }, { status: 400 });
      }

      const { campaignId, pitch, quotePrice } = body;

      const { data: camp } = await admin
        .from('campaigns')
        .select('*, publisher:publisher_profiles(*)')
        .eq('id', campaignId)
        .maybeSingle();

      if (!camp) {
        return NextResponse.json({ success: false, message: 'Campaign not found.' }, { status: 404 });
      }
      if (camp.status !== 'ACTIVE') {
        return NextResponse.json({ success: false, message: 'This campaign is not accepting applications.' }, { status: 400 });
      }

      const { data: existing } = await admin
        .from('campaign_applications')
        .select('id')
        .eq('campaign_id', campaignId)
        .eq('creator_id', ctx!.creatorProfile.id)
        .maybeSingle();

      if (existing) {
        return NextResponse.json({ success: false, message: 'You have already applied for this campaign.' }, { status: 409 });
      }

      const accounts = ctx!.creatorProfile.social_accounts || [];
      const primaryAccount =
        accounts.find((a) => a.platform === camp.platform) ||
        accounts.find((a) => a.platform === 'INSTAGRAM') ||
        accounts[0] || {
          platform: 'INSTAGRAM',
          handle: ctx!.profile.display_name ? `@${ctx!.profile.display_name.toLowerCase()}` : '@creator',
          profile_url: 'https://instagram.com',
          current_followers: 0,
          current_subscribers: 0,
          avg_reach: 0,
        };

      const snapshotProfile = {
        full_name: ctx!.profile.full_name,
        display_name: ctx!.profile.display_name || null,
        avatar_url: ctx!.profile.avatar_url || null,
        city: ctx!.profile.city || null,
        bio: ctx!.profile.bio || null,
        platform: primaryAccount.platform,
        handle: primaryAccount.handle,
        profile_url: primaryAccount.profile_url,
        followers: primaryAccount.current_followers,
        subscribers: primaryAccount.current_subscribers,
        avg_reach: primaryAccount.avg_reach,
        categories: ctx!.creatorProfile.categories || [],
        languages: ctx!.creatorProfile.languages || [],
        expected_price_min: Number(ctx!.creatorProfile.expected_price_min || 0),
        expected_price_max: Number(ctx!.creatorProfile.expected_price_max || 0),
      };

      const numericQuote = Number(quotePrice || ctx!.creatorProfile.expected_price_min || 0);

      const { data: application, error } = await admin
        .from('campaign_applications')
        .insert({
          campaign_id: campaignId,
          creator_id: ctx!.creatorProfile.id,
          status: 'SUBMITTED',
          snapshot_followers: primaryAccount.current_followers,
          snapshot_subscribers: primaryAccount.current_subscribers,
          snapshot_reach: primaryAccount.avg_reach,
          snapshot_expected_price: numericQuote,
          snapshot_profile: snapshotProfile,
          creator_pitch: pitch || '',
          creator_quote_price: numericQuote,
        })
        .select('*, campaign:campaigns(*)')
        .single();

      if (error) {
        return NextResponse.json({ success: false, message: error.message }, { status: 400 });
      }

      await admin.from('creator_activities').insert({
        creator_id: ctx!.creatorProfile.id,
        type: 'APPLICATION_SUBMITTED',
        title: 'Application Submitted',
        description: `Applied to "${camp.title}" with ₹${numericQuote.toLocaleString()} quote.`,
        link_url: '/creator/applications',
      });

      const pubUserId = camp.publisher?.user_id;
      const notificationsToInsert = [
        {
          user_id: ctx!.userId,
          title: 'Application Submitted Successfully',
          message: `Your application for "${camp.title}" was submitted with a verified profile snapshot.`,
          link_url: '/creator/applications',
        },
      ];
      if (pubUserId) {
        notificationsToInsert.push({
          user_id: pubUserId,
          title: 'New Campaign Application',
          message: `${ctx!.profile.full_name} (${primaryAccount.handle}, ${primaryAccount.current_followers.toLocaleString()} followers) applied for "${camp.title}".`,
          link_url: '/publisher/applications',
        });
      }
      await admin.from('notifications').insert(notificationsToInsert);

      return NextResponse.json({
        success: true,
        message: 'Application submitted successfully with verified profile snapshot!',
        application,
      });
    }

    if (action === 'withdraw') {
      const guard = requireRole(ctx, ['CREATOR']);
      if (guard) return guard;

      const { applicationId } = body;
      const { data: app } = await admin
        .from('campaign_applications')
        .select('*')
        .eq('id', applicationId)
        .eq('creator_id', ctx!.creatorProfile!.id)
        .maybeSingle();

      if (!app) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });

      const { data, error } = await admin
        .from('campaign_applications')
        .update({ status: 'WITHDRAWN' })
        .eq('id', applicationId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await admin.from('application_status_history').insert({
        application_id: applicationId,
        previous_status: app.status,
        new_status: 'WITHDRAWN',
        changed_by: ctx!.userId,
        notes: 'Withdrawn by creator',
      });

      return NextResponse.json({ application: data });
    }

    if (action === 'update_status') {
      const guard = requireRole(ctx, ['PUBLISHER', 'SUPER_ADMIN']);
      if (guard) return guard;

      const { applicationId, status, notes } = body;
      const { data: app } = await admin
        .from('campaign_applications')
        .select('*, campaign:campaigns(*), creator:creator_profiles(*)')
        .eq('id', applicationId)
        .maybeSingle();

      if (!app) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });

      if (
        ctx!.profile.role !== 'SUPER_ADMIN' &&
        app.campaign?.publisher_id !== ctx!.publisherProfile?.id
      ) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
      }

      const updatePayload: Record<string, unknown> = { status };
      if (notes !== undefined) updatePayload.publisher_notes = notes;

      const { data, error } = await admin
        .from('campaign_applications')
        .update(updatePayload)
        .eq('id', applicationId)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await admin.from('application_status_history').insert({
        application_id: applicationId,
        previous_status: app.status,
        new_status: status,
        changed_by: ctx!.userId,
        notes: notes || null,
      });

      if (app.creator?.user_id) {
        await admin.from('notifications').insert({
          user_id: app.creator.user_id,
          title: `Application Status: ${String(status).replace('_', ' ')}`,
          message: `Your application for "${app.campaign?.title || 'the campaign'}" moved to status: ${status}.`,
          link_url: '/creator/applications',
        });
      }

      return NextResponse.json({ application: data });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Applications API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
