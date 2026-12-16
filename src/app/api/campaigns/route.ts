import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['PUBLISHER', 'SUPER_ADMIN']);
    if (guard) return guard;

    const body = await request.json();
    const admin = createAdminClient();
    const { action } = body;

    if (action === 'create') {
      if (!ctx!.publisherProfile) {
        return NextResponse.json({ error: 'Publisher profile required to create campaigns.' }, { status: 400 });
      }
      const { data: settings } = await admin
        .from('platform_settings')
        .select('campaign_moderation_enabled')
        .eq('id', 'global_settings')
        .maybeSingle();

      const needsModeration = settings?.campaign_moderation_enabled ?? true;
      const c = body.campaign || {};

      const status = c.status === 'DRAFT' ? 'DRAFT' : needsModeration ? 'PENDING_APPROVAL' : 'ACTIVE';
      const moderationStatus = status === 'ACTIVE' ? 'APPROVED' : 'PENDING_REVIEW';

      const { data, error } = await admin
        .from('campaigns')
        .insert({
          publisher_id: ctx!.publisherProfile.id,
          title: c.title,
          brand_name: c.brand_name || ctx!.publisherProfile.organization_name,
          description: c.description,
          category: c.category || 'Lifestyle',
          campaign_type: c.campaign_type || 'PAID',
          banner_url: c.banner_url || null,
          platform: c.platform || 'INSTAGRAM',
          languages: c.languages || ['English'],
          location: c.location || 'Remote / Pan-India',
          is_remote: c.is_remote ?? true,
          min_followers: Number(c.min_followers || 0),
          max_followers: c.max_followers ? Number(c.max_followers) : null,
          required_creator_categories: c.required_creator_categories || [],
          required_gender: c.required_gender || null,
          required_city: c.required_city || null,
          min_engagement_rate: c.min_engagement_rate || null,
          preferred_experience: c.preferred_experience || null,
          shoot_types: c.shoot_types || [],
          custom_shoot_requirements: c.custom_shoot_requirements || null,
          reels_count: Number(c.reels_count || 0),
          stories_count: Number(c.stories_count || 0),
          posts_count: Number(c.posts_count || 0),
          video_duration_seconds: c.video_duration_seconds ? Number(c.video_duration_seconds) : null,
          other_deliverables: c.other_deliverables || null,
          budget_min: Number(c.budget_min || 0),
          budget_max: Number(c.budget_max || 0),
          product_details: c.product_details || null,
          start_date: c.start_date || null,
          application_deadline: c.application_deadline || new Date(Date.now() + 14 * 86400000).toISOString(),
          shoot_date: c.shoot_date || null,
          submission_deadline: c.submission_deadline || null,
          content_instructions: c.content_instructions || null,
          special_requirements: c.special_requirements || null,
          contact_instructions: c.contact_instructions || null,
          visibility: c.visibility || 'PUBLIC',
          status,
          moderation_status: moderationStatus,
        })
        .select('*, publisher:publisher_profiles(*)')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ campaign: data });
    }

    if (action === 'update_status') {
      const { campaignId, status } = body;
      const { data: existing } = await admin
        .from('campaigns')
        .select('id, publisher_id')
        .eq('id', campaignId)
        .maybeSingle();

      if (!existing) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });

      if (ctx!.profile.role !== 'SUPER_ADMIN' && existing.publisher_id !== ctx!.publisherProfile?.id) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
      }

      const { data, error } = await admin
        .from('campaigns')
        .update({ status })
        .eq('id', campaignId)
        .select('*, publisher:publisher_profiles(*)')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ campaign: data });
    }

    if (action === 'duplicate') {
      const { campaignId } = body;
      const { data: orig } = await admin
        .from('campaigns')
        .select('*')
        .eq('id', campaignId)
        .maybeSingle();

      if (!orig) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
      if (ctx!.profile.role !== 'SUPER_ADMIN' && orig.publisher_id !== ctx!.publisherProfile?.id) {
        return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
      }

      const { id: _id, created_at: _c, updated_at: _u, moderated_by: _mb, moderated_at: _ma, ...rest } = orig;
      const { data, error } = await admin
        .from('campaigns')
        .insert({
          ...rest,
          title: `${orig.title} (Copy)`,
          status: 'DRAFT',
          moderation_status: 'PENDING_REVIEW',
          rejection_reason: null,
        })
        .select('*, publisher:publisher_profiles(*)')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ campaign: data });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Campaigns API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
