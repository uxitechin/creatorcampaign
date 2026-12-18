import { cache } from 'react';
import { cookies } from 'next/headers';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type { AuthRole } from '@promo/shared-types';
import { getSupabasePublicConfig } from './config';
import { createServerSupabaseClient } from './server';

/**
 * Creates a privileged server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Returns null if not configured or if ever called outside the server.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createSupabaseAdminClient(): SupabaseClient<any> | null {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseAdminClient must never be called from browser code.');
  }
  const { url } = getSupabasePublicConfig();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  if (!url || !serviceKey) {
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function normalizePortalRole(rawRole: unknown): AuthRole | null {
  const role = String(rawRole ?? '').toUpperCase();
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return 'ADMIN';
  if (role === 'PUBLISHER' || role === 'OWNER') return 'OWNER';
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

export type PortalAuthResolution =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'unauthorized' }
  | { status: 'no_publisher' }
  | { status: 'incomplete_profile' }
  | { status: 'ok'; context: PortalSessionContext };

export function isOwnerPublisherProfileComplete(pubRow: Record<string, unknown> | null | undefined): boolean {
  if (!pubRow) return false;
  const orgName = String(pubRow.organization_name ?? '').trim();
  const phone = String(pubRow.phone ?? '').trim();
  const city = String(pubRow.city ?? '').trim();
  return orgName.length >= 2 && phone.length >= 7 && city.length >= 2;
}

async function hasSupabaseAuthCookie(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    return cookieStore.getAll().some((cookie) => cookie.name.startsWith('sb-'));
  } catch {
    return true;
  }
}

/**
 * Request-memoized via React cache() so layout.tsx and page.tsx within one SSR request
 * execute at most ONE auth check (fast local getClaims for SSR renders, strict getUser for API mutations)
 * and ONE parallel profile + publisher_profiles lookup.
 */
const resolvePortalAuthStateInternal = cache(
  async (requiredRole: AuthRole, strictUser: boolean): Promise<PortalAuthResolution> => {
    const { isConfigured } = getSupabasePublicConfig();
    if (!isConfigured) {
      return { status: 'unconfigured' };
    }

    if (!(await hasSupabaseAuthCookie())) {
      return { status: 'unauthenticated' };
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return { status: 'unconfigured' };
    }

    let userId: string | null = null;
    let userEmail = '';

    if (!strictUser) {
      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
      if (!claimsError && typeof claimsData?.claims?.sub === 'string') {
        userId = claimsData.claims.sub;
        userEmail = typeof claimsData.claims.email === 'string' ? claimsData.claims.email : '';
      }
    }

    if (!userId) {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return { status: 'unauthenticated' };
      }
      userId = user.id;
      userEmail = user.email ?? '';
    }

    const admin = createSupabaseAdminClient();
    const lookupDb = admin ?? supabase;

    const [profileResult, publisherResult] = await Promise.all([
      lookupDb
        .from('profiles')
        .select('id, email, full_name, phone, city, role, is_active, is_suspended')
        .eq('id', userId)
        .maybeSingle(),
      requiredRole === 'OWNER'
        ? lookupDb
            .from('publisher_profiles')
            .select('id, organization_name, publisher_type, website_url, city, phone, description, verified, account_status')
            .eq('user_id', userId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const profileRow = profileResult.data;
    if (profileResult.error || !profileRow) {
      return { status: 'unauthorized' };
    }

    const normalizedRole = normalizePortalRole(profileRow.role);
    if (profileRow.is_suspended || normalizedRole !== requiredRole) {
      return { status: 'unauthorized' };
    }

    let publisherProfile: PortalSessionContext['publisherProfile'] = null;
    if (requiredRole === 'OWNER') {
      const pubRow = publisherResult.data as Record<string, unknown> | null;
      if (!pubRow) {
        return { status: 'no_publisher' };
      }
      if (!isOwnerPublisherProfileComplete(pubRow)) {
        return { status: 'incomplete_profile' };
      }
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

    if (profileRow.is_active === false) {
      return { status: 'unauthorized' };
    }

    return {
      status: 'ok',
      context: {
        supabase,
        admin,
        user: { id: userId, email: userEmail || String(profileRow.email ?? '') },
        profile: {
          id: String(profileRow.id),
          email: String(profileRow.email ?? userEmail ?? ''),
          fullName: String(profileRow.full_name ?? ''),
          phone: String(profileRow.phone ?? ''),
          city: String(profileRow.city ?? ''),
          role: normalizedRole,
          isActive: Boolean(profileRow.is_active),
        },
        publisherProfile,
      },
    };
  }
);

export async function resolvePortalAuthResolution(
  requiredRole: AuthRole
): Promise<PortalAuthResolution> {
  return resolvePortalAuthStateInternal(requiredRole, false);
}

export async function getAuthenticatedPortalContext(
  requiredRole: AuthRole
): Promise<PortalSessionContext | null> {
  const resolution = await resolvePortalAuthStateInternal(requiredRole, false);
  return resolution.status === 'ok' ? resolution.context : null;
}

export async function requirePortalApiContext(
  requiredRole: AuthRole
): Promise<
  | { ok: true; context: PortalSessionContext }
  | { ok: false; response: NextResponse }
> {
  const resolution = await resolvePortalAuthStateInternal(requiredRole, true);

  if (resolution.status === 'unconfigured') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Database backend is not configured.' },
        { status: 503 }
      ),
    };
  }

  if (resolution.status === 'unauthenticated') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401 }
      ),
    };
  }

  if (resolution.status === 'unauthorized') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'You are not authorized for this portal.' },
        { status: 403 }
      ),
    };
  }

  if (resolution.status === 'no_publisher' || resolution.status === 'incomplete_profile') {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error:
            resolution.status === 'incomplete_profile'
              ? 'Please finish entering your Business Owner profile details before accessing the workspace.'
              : 'Business profile not provisioned for this account.',
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, context: resolution.context };
}
