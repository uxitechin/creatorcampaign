import { NextResponse, type NextRequest } from 'next/server';
import { contactFormSchema } from '@promo/validations';
import { SUPABASE_DISCONNECTED_MESSAGE } from '@promo/supabase';
import { createSupabaseAdminClient } from '@promo/supabase/admin';
import {
  checkRateLimit,
  getClientIp,
  verifySameOriginRequest,
} from '@promo/supabase/security';

export async function POST(request: NextRequest) {
  try {
    if (!verifySameOriginRequest(request)) {
      return NextResponse.json(
        { ok: false, error: 'Cross-origin request rejected.' },
        { status: 403 }
      );
    }

    const rate = checkRateLimit(`contact:${getClientIp(request)}`, 5, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: `Please wait ${rate.retryAfterSeconds}s before sending another inquiry.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = contactFormSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Invalid contact inquiry.' },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        { ok: false, disconnected: true, error: SUPABASE_DISCONNECTED_MESSAGE },
        { status: 503 }
      );
    }

    const { error } = await admin.from('contact_messages').insert({
      full_name: parsed.data.fullName,
      email: parsed.data.email.trim().toLowerCase(),
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: 'Could not send message right now.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to submit inquiry.' },
      { status: 500 }
    );
  }
}
