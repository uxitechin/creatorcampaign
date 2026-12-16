import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbCampaignToModel } from '@promo/shared-types';
import { isValidUuid } from '@/lib/owner-queries';

const ownerCampaignActionSchema = z.object({
  action: z.enum(['SUBMIT_FOR_APPROVAL', 'CLOSE', 'COMPLETE']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
  }

  try {
    const raw = await request.json().catch(() => null);
    const parsed = ownerCampaignActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid campaign action.' }, { status: 400 });
    }

    const { supabase, publisherProfile } = auth.context;
    const { data: existing } = await supabase
      .from('campaigns')
      .select('id, owner_id, publisher_id, status')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    if (
      existing.owner_id !== publisherProfile!.id &&
      existing.publisher_id !== publisherProfile!.id
    ) {
      return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
    }

    const action = parsed.data.action;
    let nextStatus: 'PENDING_APPROVAL' | 'CLOSED' | 'COMPLETED';

    if (action === 'SUBMIT_FOR_APPROVAL') {
      if (!['DRAFT', 'REJECTED', 'PUBLISHED', 'ACTIVE', 'PENDING_APPROVAL'].includes(existing.status)) {
        return NextResponse.json(
          { ok: false, error: 'Only draft, rejected, or open campaigns can be submitted for review.' },
          { status: 400 }
        );
      }
      nextStatus = 'PENDING_APPROVAL';
    } else if (action === 'CLOSE') {
      if (!['PUBLISHED', 'ACTIVE', 'PENDING_APPROVAL'].includes(existing.status)) {
        return NextResponse.json(
          { ok: false, error: 'Only active or pending campaigns can be closed.' },
          { status: 400 }
        );
      }
      nextStatus = 'CLOSED';
    } else {
      if (!['PUBLISHED', 'ACTIVE', 'CLOSED'].includes(existing.status)) {
        return NextResponse.json(
          { ok: false, error: 'Only published or closed campaigns can be marked completed.' },
          { status: 400 }
        );
      }
      nextStatus = 'COMPLETED';
    }

    const { data: updated, error } = await supabase
      .from('campaigns')
      .update({ status: nextStatus })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: 'Failed to update campaign status.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, campaign: mapDbCampaignToModel(updated) });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePortalApiContext('OWNER');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
  }

  const { supabase, publisherProfile } = auth.context;
  const { data: existing } = await supabase
    .from('campaigns')
    .select('id, owner_id, publisher_id, status')
    .eq('id', id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
  }

  if (
    existing.owner_id !== publisherProfile!.id &&
    existing.publisher_id !== publisherProfile!.id
  ) {
    return NextResponse.json({ ok: false, error: 'Forbidden.' }, { status: 403 });
  }

  if (existing.status !== 'DRAFT') {
    return NextResponse.json(
      { ok: false, error: 'Only draft campaigns can be deleted.' },
      { status: 400 }
    );
  }

  const { error } = await supabase.from('campaigns').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: 'Could not delete draft campaign.' }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
