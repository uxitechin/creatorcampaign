import { NextResponse, type NextRequest } from 'next/server';
import { influencerApplicationSchema } from '@promo/validations';
import { SUPABASE_DISCONNECTED_MESSAGE } from '@promo/supabase';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import {
  checkRateLimit,
  getClientIp,
  verifySameOriginRequest,
} from '@promo/supabase/security';
import { isValidUuid } from '@/lib/public-queries';

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOriginRequest(request)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-origin application submission is not allowed.' },
        { status: 403 }
      );
    }

    const ip = getClientIp(request);
    const rate = checkRateLimit(`apply:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many submissions. Please retry in ${rate.retryAfterSeconds} seconds.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }

    const parsed = influencerApplicationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || 'Invalid application input.',
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          ok: false,
          disconnected: true,
          error: SUPABASE_DISCONNECTED_MESSAGE,
        },
        { status: 503 }
      );
    }

    const v = parsed.data;
    if (!isValidUuid(v.campaignId)) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    // Derive owner_id strictly from the published campaign record in PostgreSQL.
    const { data: campaign, error: campError } = await admin
      .from('campaigns')
      .select(
        'id, owner_id, publisher_id, title, budget, budget_mode, status, application_deadline, required_influencer_count, filled_slots'
      )
      .eq('id', v.campaignId)
      .maybeSingle();

    if (campError || !campaign) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    if (campaign.status !== 'PUBLISHED' && campaign.status !== 'ACTIVE') {
      return NextResponse.json(
        { ok: false, error: 'This campaign is no longer accepting applications.' },
        { status: 400 }
      );
    }

    if (campaign.application_deadline) {
      const deadlineTime = new Date(campaign.application_deadline).getTime();
      const endOfDeadlineDay = Number.isNaN(deadlineTime) ? null : deadlineTime + 86_400_000;
      if (endOfDeadlineDay !== null && Date.now() > endOfDeadlineDay) {
        return NextResponse.json(
          { ok: false, error: 'The application deadline for this campaign has passed.' },
          { status: 400 }
        );
      }
    }

    const remainingSlots =
      Number(campaign.required_influencer_count ?? 1) - Number(campaign.filled_slots ?? 0);
    if (remainingSlots <= 0) {
      return NextResponse.json(
        { ok: false, error: 'All creator slots for this campaign have already been filled.' },
        { status: 400 }
      );
    }

    if (campaign.budget_mode === 'FIXED' && !v.budgetAccepted) {
      return NextResponse.json(
        { ok: false, error: 'You must accept the fixed campaign budget to apply.' },
        { status: 400 }
      );
    }

    const derivedOwnerId = campaign.owner_id || campaign.publisher_id;
    if (!derivedOwnerId) {
      return NextResponse.json(
        { ok: false, error: 'Campaign owner configuration is incomplete.' },
        { status: 500 }
      );
    }

    const normalizedEmail = v.email.trim().toLowerCase();

    const { data: inserted, error: insertError } = await admin
      .from('campaign_applications')
      .insert({
        campaign_id: campaign.id,
        owner_id: derivedOwnerId,
        full_name: v.fullName,
        mobile_number: v.mobileNumber,
        email: normalizedEmail,
        location: v.location,
        instagram_url: v.instagramUrl || null,
        instagram_followers: v.instagramFollowers,
        youtube_url: v.youtubeUrl || null,
        youtube_subscribers: v.youtubeSubscribers,
        other_social_links: v.otherSocialLinks || null,
        campaign_budget: Number(campaign.budget ?? v.campaignBudget),
        expected_charges:
          campaign.budget_mode === 'FIXED'
            ? Number(campaign.budget ?? v.campaignBudget)
            : Number(v.expectedCharges ?? 0),
        budget_accepted: campaign.budget_mode === 'FIXED' ? Boolean(v.budgetAccepted) : true,
        availability: v.availability,
        preferred_timings: v.preferredTimings,
        additional_notes: v.additionalNotes || null,
        status: 'SUBMITTED',
      })
      .select('id')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          {
            ok: false,
            error: 'An application with this email has already been submitted for this campaign.',
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: 'Unable to save application. Please review your details.' },
        { status: 400 }
      );
    }

    // trg_sync_campaign_counters_and_notify updates applications_count, filled_slots, and owner notifications atomically.
    return NextResponse.json({ ok: true, applicationId: inserted.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to process application submission.' },
      { status: 500 }
    );
  }
}
