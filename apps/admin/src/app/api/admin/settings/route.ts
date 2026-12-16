import { NextResponse } from 'next/server';
import { platformSettingsSchema } from '@promo/validations';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbSettingsToModel } from '@promo/shared-types';

export async function PATCH(request: Request) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = platformSettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid platform settings.' },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const db = auth.context.admin ?? auth.context.supabase;

    const { data: updated, error } = await db
      .from('platform_settings')
      .upsert(
        {
          id: 'global_settings',
          platform_name: v.platformName,
          require_campaign_approval: v.requireCampaignApproval,
          allow_owner_registration: v.allowOwnerRegistration,
          maintenance_mode: v.maintenanceMode,
          min_campaign_budget: v.minCampaignBudget,
          support_email: v.supportEmail,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { ok: false, error: 'Failed to update platform settings.' },
        { status: 400 }
      );
    }

    await db.from('audit_logs').insert({
      actor_id: auth.context.profile.id,
      actor_name: auth.context.profile.fullName || auth.context.profile.email,
      actor_role: 'ADMIN',
      action: 'PLATFORM_SETTINGS_UPDATED',
      entity_type: 'platform_settings',
      entity_id: 'global_settings',
      new_value: JSON.stringify({
        requireCampaignApproval: v.requireCampaignApproval,
        allowOwnerRegistration: v.allowOwnerRegistration,
        minCampaignBudget: v.minCampaignBudget,
      }),
    });

    return NextResponse.json({ ok: true, settings: mapDbSettingsToModel(updated) });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
