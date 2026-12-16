import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type { AuthRole } from '@promo/shared-types';
import { getSupabasePublicConfig } from './config';
import { createServerSupabaseClient } from './server';

/**
 * Creates a server-only privileged Supabase admin client using
 * SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY.
 * Throws if invoked in browser code.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createSupabaseAdminClient(): SupabaseClient<any> | null {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseAdminClient may only run in trusted server environments.');
  }

  const { url } = getSupabasePublicConfig();
  const secretKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim();
  if (!url || !secretKey) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function normalizePortalRole(rawRole: unknown): AuthRole | null {
  const r = String(rawRole ?? '').toUpperCase();
  if (r === 'ADMIN' || r === 'SUPER_ADMIN') return 'ADMIN';
  if (r === 'OWNER' || r === 'PUBLISHER') return 'OWNER';
  return null;
}

export interface PortalSessionContext {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: SupabaseClient<any> | null;
  user: { id: string; email: string };
  profile: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
    city: string;
    role: AuthRole;
    isActive: boolean;
  };
  publisherProfile: {
    id: string;
    organizationName: string;
    publisherType: 'BRAND' | 'AGENCY' | 'COORDINATOR';
    websiteUrl: string;
    city: string;
    phone: string;
    description: string;
    verified: boolean;
  } | null;
}

export async function getAuthenticatedPortalContext(
  requiredRole: AuthRole
): Promise<PortalSessionContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, city, role, is_active, is_suspended')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profileRow) return null;

  const normalizedRole = normalizePortalRole(profileRow.role);
  if (
    !profileRow.is_active ||
    profileRow.is_suspended ||
    normalizedRole !== requiredRole
  ) {
    return null;
  }

  let publisherProfile: PortalSessionContext['publisherProfile'] = null;
  if (requiredRole === 'OWNER') {
    const { data: pubRow } = await supabase
      .from('publisher_profiles')
      .select('id, organization_name, publisher_type, website_url, city, phone, description, verified')
      .eq('user_id', user.id)
      .maybeSingle();

    if (pubRow) {
      const pubTypeRaw = String(pubRow.publisher_type ?? 'BRAND').toUpperCase();
      publisherProfile = {
        id: String(pubRow.id),
        organizationName: String(pubRow.organization_name ?? ''),
        publisherType:
          pubTypeRaw === 'AGENCY' || pubTypeRaw === 'COORDINATOR' ? pubTypeRaw : 'BRAND',
        websiteUrl: String(pubRow.website_url ?? ''),
        city: String(pubRow.city ?? ''),
        phone: String(pubRow.phone ?? ''),
        description: String(pubRow.description ?? ''),
        verified: Boolean(pubRow.verified),
      };
    }
  }

  return {
    supabase,
    admin: createSupabaseAdminClient(),
    user: { id: user.id, email: user.email ?? profileRow.email ?? '' },
    profile: {
      id: String(profileRow.id),
      email: String(profileRow.email ?? user.email ?? ''),
      fullName: String(profileRow.full_name ?? ''),
      phone: String(profileRow.phone ?? ''),
      city: String(profileRow.city ?? ''),
      role: normalizedRole,
      isActive: Boolean(profileRow.is_active),
    },
    publisherProfile,
  };
}

export async function requirePortalApiContext(
  requiredRole: AuthRole
): Promise<
  | { ok: true; context: PortalSessionContext }
  | { ok: false; response: NextResponse }
> {
  const { isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Database backend is not configured.' },
        { status: 503 }
      ),
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Authentication service unavailable.' },
        { status: 503 }
      ),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401 }
      ),
    };
  }

  const context = await getAuthenticatedPortalContext(requiredRole);
  if (!context) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'You are not authorized for this portal.' },
        { status: 403 }
      ),
    };
  }

  if (requiredRole === 'OWNER' && !context.publisherProfile) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Business profile not provisioned for this account.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, context };
}
