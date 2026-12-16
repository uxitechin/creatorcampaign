import { NextResponse } from 'next/server';
import { z } from 'zod';
import { categorySchema } from '@promo/validations';
import { requirePortalApiContext } from '@promo/supabase/admin';
import { mapDbCategoryToModel } from '@promo/shared-types';
import { isValidUuid } from '@/lib/admin-queries';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const toggleCategorySchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export async function POST(request: Request) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = categorySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid category.' },
        { status: 400 }
      );
    }

    const slug = toSlug(parsed.data.name);
    if (!slug) {
      return NextResponse.json({ ok: false, error: 'Category slug is invalid.' }, { status: 400 });
    }

    const db = auth.context.admin ?? auth.context.supabase;
    const { data: inserted, error } = await db
      .from('campaign_categories')
      .insert({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        is_active: true,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { ok: false, error: 'A category with this name already exists.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ ok: false, error: 'Could not add category.' }, { status: 400 });
    }

    await db.from('audit_logs').insert({
      actor_id: auth.context.profile.id,
      actor_name: auth.context.profile.fullName || auth.context.profile.email,
      actor_role: 'ADMIN',
      action: 'CATEGORY_CREATED',
      entity_type: 'campaign_categories',
      entity_id: inserted.id,
      new_value: inserted.name,
    });

    return NextResponse.json({ ok: true, category: mapDbCategoryToModel(inserted, 0) }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requirePortalApiContext('ADMIN');
  if (!auth.ok) return auth.response;

  try {
    const raw = await request.json().catch(() => null);
    const parsed = toggleCategorySchema.safeParse(raw);
    if (!parsed.success || !isValidUuid(parsed.data.id)) {
      return NextResponse.json({ ok: false, error: 'Invalid category payload.' }, { status: 400 });
    }

    const db = auth.context.admin ?? auth.context.supabase;
    const { error } = await db
      .from('campaign_categories')
      .update({ is_active: parsed.data.isActive })
      .eq('id', parsed.data.id);

    if (error) {
      return NextResponse.json({ ok: false, error: 'Could not update category status.' }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Internal server error.' }, { status: 500 });
  }
}
