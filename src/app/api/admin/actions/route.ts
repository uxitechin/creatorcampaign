import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext, requireRole } from '@/lib/supabase/auth-helpers';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    const guard = requireRole(ctx, ['SUPER_ADMIN']);
    if (guard) return guard;

    const body = await request.json();
    const admin = createAdminClient();
    const { action } = body;

    const writeAudit = async (
      auditAction: string,
      entityType: string,
      entityId: string,
      previousValue: string | null,
      newValue: string | null,
      reason: string | null
    ) => {
      const { data: log } = await admin
        .from('audit_logs')
        .insert({
          actor_id: ctx!.userId,
          actor_name: ctx!.profile.full_name || 'Super Admin Governance',
          actor_role: ctx!.profile.role,
          action: auditAction,
          entity_type: entityType,
          entity_id: String(entityId),
          previous_value: previousValue,
          new_value: newValue,
          reason: reason || 'Administrative decision',
        })
        .select('*')
        .single();
      return log;
    };

    if (action === 'approve_campaign') {
      const { campaignId } = body;
      const { data: camp } = await admin
        .from('campaigns')
        .update({
          status: 'ACTIVE',
          moderation_status: 'APPROVED',
          moderated_by: ctx!.profile.full_name,
          moderated_at: new Date().toISOString(),
        })
        .eq('id', campaignId)
        .select('*, publisher:publisher_profiles(*)')
        .single();

      const log = await writeAudit(
        'CAMPAIGN_APPROVED',
        'CAMPAIGN',
        campaignId,
        'PENDING_REVIEW',
        'ACTIVE',
        'Approved campaign for public listing'
      );

      if (camp?.publisher?.user_id) {
        await admin.from('notifications').insert({
          user_id: camp.publisher.user_id,
          title: 'Campaign Approved & Live!',
          message: `Your campaign "${camp.title}" was approved by Super Admin and is now open for creator applications.`,
          link_url: '/publisher/campaigns',
        });
      }

      return NextResponse.json({ campaign: camp, log });
    }

    if (action === 'reject_campaign') {
      const { campaignId, reason } = body;
      const { data: camp } = await admin
        .from('campaigns')
        .update({
          status: 'PAUSED',
          moderation_status: 'REJECTED',
          rejection_reason: reason,
          moderated_by: ctx!.profile.full_name,
          moderated_at: new Date().toISOString(),
        })
        .eq('id', campaignId)
        .select('*, publisher:publisher_profiles(*)')
        .single();

      const log = await writeAudit('CAMPAIGN_REJECTED', 'CAMPAIGN', campaignId, 'ACTIVE', 'REJECTED', reason);

      if (camp?.publisher?.user_id) {
        await admin.from('notifications').insert({
          user_id: camp.publisher.user_id,
          title: 'Campaign Moderation Notice',
          message: `Campaign "${camp.title}" was declined or paused by Admin. Reason: ${reason}`,
          link_url: '/publisher/campaigns',
        });
      }

      return NextResponse.json({ campaign: camp, log });
    }

    if (action === 'suspend_user') {
      const { userId, reason } = body;
      await admin
        .from('profiles')
        .update({ is_active: false, is_suspended: true, suspension_reason: reason })
        .eq('id', userId);

      const log = await writeAudit('USER_SUSPENDED', 'USER', userId, 'ACTIVE', 'SUSPENDED', reason);

      await admin.from('notifications').insert({
        user_id: userId,
        title: 'Account Restricted',
        message: `Your account has been suspended by Administration. Reason: ${reason}`,
        link_url: '/',
      });

      return NextResponse.json({ ok: true, log });
    }

    if (action === 'restore_user') {
      const { userId } = body;
      await admin
        .from('profiles')
        .update({ is_active: true, is_suspended: false, suspension_reason: null })
        .eq('id', userId);

      const log = await writeAudit(
        'USER_RESTORED',
        'USER',
        userId,
        'SUSPENDED',
        'ACTIVE',
        'Account restored to good standing.'
      );

      return NextResponse.json({ ok: true, log });
    }

    if (action === 'update_user_notes') {
      const { userId, notes } = body;
      await admin.from('profiles').update({ admin_notes: notes }).eq('id', userId);
      const log = await writeAudit(
        'USER_ADMIN_NOTES_UPDATED',
        'USER',
        userId,
        null,
        notes,
        'Admin internal note saved'
      );
      return NextResponse.json({ ok: true, log });
    }

    if (action === 'resolve_report') {
      const { reportId, status, notes } = body;
      const { data: report } = await admin
        .from('moderation_reports')
        .update({
          status,
          admin_notes: notes || null,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', reportId)
        .select('*')
        .single();

      const log = await writeAudit('MODERATION_REPORT_RESOLVED', 'MODERATION', reportId, 'OPEN', status, notes || null);
      return NextResponse.json({ report, log });
    }

    if (action === 'update_settings') {
      const { settings } = body;
      const { data: updated } = await admin
        .from('platform_settings')
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq('id', 'global_settings')
        .select('*')
        .single();

      const log = await writeAudit(
        'PLATFORM_SETTINGS_UPDATED',
        'SETTINGS',
        'global_settings',
        'PREV',
        'UPDATED',
        'Platform settings saved'
      );
      return NextResponse.json({ settings: updated, log });
    }

    if (action === 'log_audit') {
      const log = await writeAudit(
        body.auditAction,
        body.entityType,
        body.entityId,
        body.prev || null,
        body.next || null,
        body.reason || null
      );
      return NextResponse.json({ log });
    }

    return NextResponse.json({ error: 'Invalid admin action.' }, { status: 400 });
  } catch (error) {
    console.error('Admin actions API error:', error);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
