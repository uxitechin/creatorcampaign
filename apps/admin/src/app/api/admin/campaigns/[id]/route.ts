import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbCampaignToModel } from '@promo/shared-types';
import { isValidUuid } from '@/lib/admin-queries';

const moderateCampaignSchema = z.object({
  status: z.enum(['PUBLISHED', 'REJECTED', 'CLOSED', 'COMPLETED']),
  rejectionReason: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
  }

  try {
    const raw = await request.json().catch(() => null);
    const parsed = moderateCampaignSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid moderation payload.' }, { status: 400 });
    }

    const { status, rejectionReason } = parsed.data;
    if (status === 'REJECTED' && (!rejectionReason || rejectionReason.length < 4)) {
      return NextResponse.json(
        { ok: false, error: 'Provide a clear rejection reason for the business owner.' },
        { status: 400 }
      );
    }

    const db = auth.context.admin ?? auth.context.supabase;

    const { data: existing } = await db
      .from('campaigns')
      .select('id, title, status, owner_id, publisher_id')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    const { data: updated, error: updateErr } = await db
      .from('campaigns')
      .update({
        status,
        moderation_status: status === 'PUBLISHED' ? 'APPROVED' : status,
        rejection_reason: status === 'REJECTED' ? rejectionReason : null,
        moderated_by: auth.context.profile.email,
        moderated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { ok: false, error: 'Could not update campaign moderation status.' },
        { status: 400 }
      );
    }

    // Notify owning business owner + record governance audit log
    const pubId = existing.owner_id || existing.publisher_id;
    if (pubId) {
      const { data: pubRow } = await db
        .from('publisher_profiles')
        .select('user_id')
        .eq('id', pubId)
        .maybeSingle();

      if (pubRow?.user_id) {
        const message =
          status === 'PUBLISHED'
            ? `Your campaign "${existing.title}" has been approved and is now live for creators.`
            : status === 'REJECTED'
            ? `Your campaign "${existing.title}" requires changes: ${rejectionReason}`
            : `Your campaign "${existing.title}" status changed to ${status}.`;

        await db.from('notifications').insert({
          user_id: pubRow.user_id,
          title: `Campaign ${status === 'PUBLISHED' ? 'Published' : status.replace('_', ' ')}`,
          message,
          link_url: `/campaigns/${existing.id}`,
        });
      }
    }

    await db.from('audit_logs').insert({
      actor_id: auth.context.profile.id,
      actor_name: auth.context.profile.fullName || auth.context.profile.email,
      actor_role: 'ADMIN',
      action: `CAMPAIGN_${status}`,
      entity_type: 'campaign',
      entity_id: existing.id,
      previous_value: existing.status,
      new_value: status,
      reason: rejectionReason || null,
    });

    return NextResponse.json({ ok: true, campaign: mapDbCampaignToModel(updated) });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
