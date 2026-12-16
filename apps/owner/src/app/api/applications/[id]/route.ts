import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbApplicationToModel } from '@promo/shared-types';
import { isValidUuid } from '@/lib/owner-queries';

const decisionSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'UNDER_REVIEW']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json({ ok: false, error: 'Application not found.' }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const parsed = decisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid status value.' }, { status: 400 });
    }

    const { supabase, publisherProfile } = auth.context;

    // Verify application belongs to a campaign owned by this authenticated owner
    const { data: application } = await supabase
      .from('campaign_applications')
      .select('id, owner_id, campaign_id, status')
      .eq('id', id)
      .maybeSingle();

    if (!application) {
      return NextResponse.json({ ok: false, error: 'Application not found.' }, { status: 404 });
    }

    if (application.owner_id !== publisherProfile!.id) {
      return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
    }

    if (parsed.data.status === 'ACCEPTED' && application.status !== 'ACCEPTED') {
      const { data: parentCampaign } = await supabase
        .from('campaigns')
        .select('required_influencer_count, filled_slots')
        .eq('id', application.campaign_id)
        .maybeSingle();

      if (
        parentCampaign &&
        Number(parentCampaign.filled_slots ?? 0) >=
          Number(parentCampaign.required_influencer_count ?? 1)
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: 'All required influencer slots for this campaign are already accepted.',
          },
          { status: 400 }
        );
      }
    }

    const { data: updated, error } = await supabase
      .from('campaign_applications')
      .update({ status: parsed.data.status })
      .eq('id', id)
      .select('*, campaigns(title, brand_name, budget_mode)')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: 'Could not update application status.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      application: mapDbApplicationToModel(updated),
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
