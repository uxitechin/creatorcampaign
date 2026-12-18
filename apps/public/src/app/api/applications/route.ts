import { NextResponse, type NextRequest } from 'next/server';
import {
  influencerApplicationSchema,
  isInstagramUrlRequirement,
  validateDynamicRequirementAnswers,
  type DynamicRequirementSpec,
} from '@promo/validations';
import { mapDbRequirementToModel } from '@promo/shared-types';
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
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Invalid JSON request payload.' },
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

    const campaignId = String((rawBody as Record<string, unknown>).campaignId ?? '');
    if (!isValidUuid(campaignId)) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    // Fetch trusted campaign & its saved requirements strictly from PostgreSQL
    const [
      { data: campaign, error: campError },
      { data: reqRows, error: reqError },
    ] = await Promise.all([
      admin
        .from('campaigns')
        .select(
          'id, owner_id, publisher_id, title, platform, budget, budget_max, budget_mode, status, application_deadline, required_influencer_count, filled_slots'
        )
        .eq('id', campaignId)
        .maybeSingle(),
      admin
        .from('campaign_requirements')
        .select('id, campaign_id, title, description, input_type, options, is_required, display_order')
        .eq('campaign_id', campaignId)
        .order('display_order', { ascending: true }),
    ]);

    if (campError || !campaign) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }
    if (reqError) {
      return NextResponse.json(
        { ok: false, error: 'Unable to load campaign requirements. Please try again.' },
        { status: 500 }
      );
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

    // Override platform, budgetMode, and campaignBudget from trusted DB row so client cannot spoof rules
    const trustedValidationPayload = {
      ...(rawBody as Record<string, unknown>),
      campaignId: campaign.id,
      platform: campaign.platform,
      budgetMode: campaign.budget_mode,
      campaignBudget: Number(campaign.budget ?? 0),
    };

    const parsed = influencerApplicationSchema.safeParse(trustedValidationPayload);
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

    const v = parsed.data;
    const mappedRequirements = (reqRows ?? []).map((r) => mapDbRequirementToModel(r));
    const specs: DynamicRequirementSpec[] = mappedRequirements.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      inputType: r.inputType,
      options: r.options,
      isRequired: r.isRequired,
    }));

    // Keep single Instagram URL input seamlessly synced with any Owner-configured Instagram URL requirement
    const syncedCustomAnswers: Record<string, unknown> = { ...(v.customAnswers ?? {}) };
    for (const spec of specs) {
      if (isInstagramUrlRequirement(spec)) {
        const existing = String(syncedCustomAnswers[spec.id] ?? '').trim();
        if (!existing && v.instagramUrl) {
          syncedCustomAnswers[spec.id] = v.instagramUrl;
        }
      }
    }

    const dynamicResult = validateDynamicRequirementAnswers(specs, syncedCustomAnswers);
    if (!dynamicResult.valid) {
      const firstErr = Object.values(dynamicResult.errorsById)[0];
      return NextResponse.json(
        {
          ok: false,
          error: firstErr || 'Please complete all mandatory campaign requirements.',
          requirementErrors: dynamicResult.errorsById,
        },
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

    // Extract optional email / city if provided via dynamic EMAIL requirement or legacy field
    const emailFromReq = dynamicResult.structuredAnswers.find(
      (a) => a.inputType === 'EMAIL' && typeof a.value === 'string' && a.value.trim()
    );
    const normalizedEmail = String(emailFromReq?.value || v.email || '')
      .trim()
      .toLowerCase();

    const cityFromReq = dynamicResult.structuredAnswers.find(
      (a) =>
        typeof a.value === 'string' &&
        a.value.trim() &&
        /city|location/i.test(a.title)
    );
    const derivedLocation = String(v.location || cityFromReq?.value || '').trim();

    const cleanPhoneDigits = v.mobileNumber.replace(/[^0-9]/g, '');
    if (cleanPhoneDigits.length >= 8) {
      const { data: existingApps } = await admin
        .from('campaign_applications')
        .select('id, mobile_number')
        .eq('campaign_id', campaign.id);
      const dupMobile = (existingApps ?? []).some(
        (row) => String(row.mobile_number ?? '').replace(/[^0-9]/g, '') === cleanPhoneDigits
      );
      if (dupMobile) {
        return NextResponse.json(
          {
            ok: false,
            error: 'An application with this mobile number has already been submitted for this campaign.',
          },
          { status: 409 }
        );
      }
    }

    const isInstagramIncluded =
      campaign.platform === 'INSTAGRAM' ||
      campaign.platform === 'BOTH' ||
      campaign.platform === 'OTHER';
    const isYouTubeIncluded =
      campaign.platform === 'YOUTUBE' || campaign.platform === 'BOTH';

    const { data: inserted, error: insertError } = await admin
      .from('campaign_applications')
      .insert({
        campaign_id: campaign.id,
        owner_id: derivedOwnerId,
        full_name: v.fullName,
        mobile_number: v.mobileNumber,
        email: normalizedEmail,
        location: derivedLocation,
        instagram_url: v.instagramUrl,
        instagram_followers: isInstagramIncluded ? v.instagramFollowers : 0,
        youtube_url: isYouTubeIncluded && v.youtubeUrl ? v.youtubeUrl : null,
        youtube_subscribers: isYouTubeIncluded ? v.youtubeSubscribers : 0,
        other_social_links: v.otherSocialLinks || null,
        campaign_budget: Number(campaign.budget ?? 0),
        budget_mode: campaign.budget_mode,
        expected_charges:
          campaign.budget_mode === 'FIXED'
            ? Number(campaign.budget ?? 0)
            : campaign.budget_mode === 'NEGOTIABLE'
            ? Number(v.expectedCharges ?? 0)
            : null,
        budget_accepted: campaign.budget_mode === 'FIXED' ? Boolean(v.budgetAccepted) : false,
        availability: v.availability || '',
        preferred_timings: v.preferredTimings || '',
        additional_notes: v.additionalNotes || null,
        custom_answers: dynamicResult.structuredAnswers,
        requirements_snapshot: mappedRequirements,
        snapshot_followers: v.instagramFollowers,
        snapshot_profile: {
          fullName: v.fullName,
          mobileNumber: v.mobileNumber,
          instagramUrl: v.instagramUrl,
          instagramFollowers: v.instagramFollowers,
          youtubeUrl: isYouTubeIncluded ? v.youtubeUrl || null : null,
          youtubeSubscribers: isYouTubeIncluded ? v.youtubeSubscribers : 0,
          budgetMode: campaign.budget_mode,
        },
        status: 'SUBMITTED',
      })
      .select('id')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          {
            ok: false,
            error: 'An application with this contact details has already been submitted for this campaign.',
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { ok: false, error: 'Unable to save application. Please review your details.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, applicationId: inserted.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to process application submission.' },
      { status: 500 }
    );
  }
}
