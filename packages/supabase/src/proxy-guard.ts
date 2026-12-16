import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { AuthRole } from '@promo/shared-types';
import { getSupabasePublicConfig } from './config';

interface PortalProxyOptions {
  requiredRole: AuthRole;
  loginPath: string;
  publicPaths: Set<string>;
}

/**
 * Shared Next.js 16 proxy helper for protected portals (Owner / Admin).
 * When Supabase is configured, enforces server-side session & role checks.
 * When Supabase is disconnected, flags UI preview mode safely without bypassing real auth.
 */
export async function handlePortalProxy(
  request: NextRequest,
  { requiredRole, loginPath, publicPaths }: PortalProxyOptions
): Promise<NextResponse> {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  const { pathname } = request.nextUrl;

  if (!isConfigured) {
    const response = NextResponse.next({ request });
    response.headers.set('x-ui-preview-mode', 'disconnected');
    return response;
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (pathname.startsWith('/api/')) {
    return response;
  }

  if (publicPaths.has(pathname)) {
    return response;
  }

  if (!user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = loginPath;
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active, is_suspended')
    .eq('id', user.id)
    .maybeSingle();

  const role = profile?.role as string | undefined;
  const normalizedRole =
    role === 'SUPER_ADMIN' || role === 'ADMIN'
      ? 'ADMIN'
      : role === 'PUBLISHER' || role === 'OWNER'
      ? 'OWNER'
      : null;

  if (!profile || profile.is_suspended || profile.is_active === false || normalizedRole !== requiredRole) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = loginPath;
    redirectUrl.searchParams.set('error', 'unauthorized');
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}
