import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createCampaignSchema } from '@promo/validations';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbCampaignToModel } from '@promo/shared-types';

const createCampaignPayloadSchema = createCampaignSchema.extend({
  saveAsDraft: z.boolean().optional().default(false),
});

export async function GET() {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  const { supabase, publisherProfile } = auth.context;
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .or(`owner_id.eq.${publisherProfile!.id},publisher_id.eq.${publisherProfile!.id}`)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: 'Failed to load campaigns.' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    campaigns: (data ?? []).map((row) => mapDbCampaignToModel(row)),
  });
}

export async function POST(request: Request) {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = createCampaignPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid campaign details.',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const startTs = new Date(v.startDate).getTime();
    const deadlineTs = new Date(v.applicationDeadline).getTime();
    if (Number.isNaN(startTs) || Number.isNaN(deadlineTs)) {
      return NextResponse.json(
        { ok: false, error: 'Provide valid start and deadline dates.' },
        { status: 400 }
      );
    }

    const { supabase, admin, publisherProfile } = auth.context;

    const { data: settingsRow } = await supabase
      .from('platform_settings')
      .select('min_campaign_budget, require_campaign_approval')
      .eq('id', 'global_settings')
      .maybeSingle();

    const minBudget = Number(settingsRow?.min_campaign_budget ?? 0);
    if (v.promotionType !== 'BARTER' && v.budget < minBudget) {
      return NextResponse.json(
        {
          ok: false,
          error: `Paid/Hybrid campaigns require a minimum budget of ₹${minBudget.toLocaleString('en-IN')}.`,
        },
        { status: 400 }
      );
    }

    const requireApproval = settingsRow?.require_campaign_approval !== false;
    const targetStatus = v.saveAsDraft
      ? 'DRAFT'
      : requireApproval
      ? 'PENDING_APPROVAL'
      : 'PUBLISHED';

    const dbClient = targetStatus === 'PUBLISHED' && admin ? admin : supabase;

    const { data: inserted, error: insertError } = await dbClient
      .from('campaigns')
      .insert({
        publisher_id: publisherProfile!.id,
        owner_id: publisherProfile!.id,
        title: v.title,
        brand_name: v.businessName,
        category: v.category,
        description: v.description,
        platform: v.platform,
        campaign_type: v.promotionType,
        location: v.location,
        budget: v.budget,
        budget_mode: v.budgetMode,
        required_influencer_count: v.requiredInfluencerCount,
        start_date: v.startDate,
        application_deadline: new Date(`${v.applicationDeadline}T23:59:59.000Z`).toISOString(),
        required_timings: v.requiredTimings,
        content_instructions: v.specialInstructions,
        special_requirements: v.additionalInformation,
        visibility: 'PUBLIC',
        status: targetStatus,
      })
      .select('*')
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { ok: false, error: 'Unable to create campaign. Please review all fields.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, campaign: mapDbCampaignToModel(inserted) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to create campaign.' },
      { status: 500 }
    );
  }
}
