import { NextResponse } from 'next/server';
import { z } from 'zod';
import { adminProvisionOwnerSchema } from '@promo/validations';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { isValidUuid } from '@/lib/admin-queries';

const toggleOwnerSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = toggleOwnerSchema.safeParse(raw);
    if (!parsed.success || !isValidUuid(parsed.data.userId)) {
      return NextResponse.json({ ok: false, error: 'Invalid owner status request.' }, { status: 400 });
    }

    const { userId, isActive } = parsed.data;
    const db = auth.context.admin ?? auth.context.supabase;

    const { data: existing } = await db
      .from('profiles')
      .select('id, email, role, is_active')
      .eq('id', userId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Owner account not found.' }, { status: 404 });
    }

    if (String(existing.role).toUpperCase() === 'ADMIN' || String(existing.role).toUpperCase() === 'SUPER_ADMIN') {
      return NextResponse.json(
        { ok: false, error: 'Administrator accounts cannot be deactivated here.' },
        { status: 400 }
      );
    }

    const { error } = await db
      .from('profiles')
      .update({ is_active: isActive, is_suspended: !isActive })
      .eq('id', userId);

    if (error) {
      return NextResponse.json({ ok: false, error: 'Could not update owner account.' }, { status: 400 });
    }

    await db.from('audit_logs').insert({
      actor_id: auth.context.profile.id,
      actor_name: auth.context.profile.fullName || auth.context.profile.email,
      actor_role: 'ADMIN',
      action: isActive ? 'OWNER_ACTIVATED' : 'OWNER_DEACTIVATED',
      entity_type: 'profile',
      entity_id: userId,
      previous_value: String(existing.is_active),
      new_value: String(isActive),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  if (!auth.context.admin) {
    return NextResponse.json(
      { ok: false, error: 'Server administrative credentials are required to invite owners.' },
      { status: 503 }
    );
  }

  try {
    const raw = await request.json().catch(() => null);
    const parsed = adminProvisionOwnerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid owner invitation details.' },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const ownerPortalUrl = (
      process.env.NEXT_PUBLIC_OWNER_PORTAL_URL || 'https://owner-creatorscampaign.vercel.app'
    ).replace(/\/+$/, '');

    const { data: invited, error: inviteErr } =
      await auth.context.admin.auth.admin.inviteUserByEmail(v.email.trim().toLowerCase(), {
        redirectTo: `${ownerPortalUrl}/auth/callback?next=/reset-password`,
        data: {
          full_name: v.fullName,
          business_name: v.businessName,
          business_type: v.businessType,
          phone: v.phone,
          city: v.city,
        },
      });

    if (inviteErr || !invited?.user) {
      return NextResponse.json(
        { ok: false, error: inviteErr?.message || 'Could not send invitation email.' },
        { status: 400 }
      );
    }

    await auth.context.admin.from('audit_logs').insert({
      actor_id: auth.context.profile.id,
      actor_name: auth.context.profile.fullName || auth.context.profile.email,
      actor_role: 'ADMIN',
      action: 'OWNER_INVITED',
      entity_type: 'profile',
      entity_id: invited.user.id,
      new_value: v.email.trim().toLowerCase(),
    });

    return NextResponse.json({ ok: true, userId: invited.user.id }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to invite business owner.' }, { status: 500 });
  }
}
