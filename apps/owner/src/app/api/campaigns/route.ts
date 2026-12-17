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
    .select('*, campaign_requirements(*)')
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
    if (
      v.promotionType === 'PAID' &&
      v.budgetMode === 'FIXED' &&
      v.budget < minBudget
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `Fixed-budget Paid campaigns require a minimum budget of ₹${minBudget.toLocaleString('en-IN')}.`,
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
    const normalizedBudget = v.budgetMode === 'PROFILE_BASED' ? 0 : v.budget;
    const normalizedBudgetMax =
      v.budgetMode === 'NEGOTIABLE' && v.budgetMax && v.budgetMax > 0 ? v.budgetMax : null;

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
        custom_promotion_type: v.promotionType === 'CUSTOM' ? v.customPromotionType.trim() : null,
        location: v.location,
        budget: normalizedBudget,
        budget_max: normalizedBudgetMax,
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

    let savedReqs: unknown[] = [];
    if (v.requirements.length > 0) {
      const reqRowsToInsert = v.requirements.map((req, idx) => ({
        campaign_id: inserted.id,
        title: req.title.trim(),
        description: req.description.trim(),
        input_type: req.inputType,
        options:
          req.inputType === 'SINGLE_SELECT' || req.inputType === 'MULTI_SELECT'
            ? Array.from(new Set(req.options.map((o) => o.trim()).filter(Boolean)))
            : [],
        is_required: Boolean(req.isRequired),
        display_order: idx,
      }));

      const { data: reqInserted, error: reqError } = await dbClient
        .from('campaign_requirements')
        .insert(reqRowsToInsert)
        .select('*')
        .order('display_order', { ascending: true });

      if (reqError) {
        // Rollback campaign row cleanly so no partial campaign without configured requirements remains
        await (admin ?? dbClient).from('campaigns').delete().eq('id', inserted.id);
        return NextResponse.json(
          { ok: false, error: 'Failed to save custom campaign requirements. Please try again.' },
          { status: 400 }
        );
      }

      savedReqs = reqInserted ?? [];
    }

    return NextResponse.json(
      {
        ok: true,
        campaign: mapDbCampaignToModel({
          ...inserted,
          campaign_requirements: savedReqs,
        }),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to create campaign.' },
      { status: 500 }
    );
  }
}
