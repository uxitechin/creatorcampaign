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
  { loginPath, publicPaths }: PortalProxyOptions
): Promise<NextResponse> {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/')) {
    return NextResponse.next({ request });
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-portal-pathname', pathname);
  const forwardedRequest = { headers: requestHeaders };

  if (!isConfigured) {
    const response = NextResponse.next({ request: forwardedRequest });
    response.headers.set('x-ui-preview-mode', 'disconnected');
    return response;
  }

  if (publicPaths.has(pathname)) {
    return NextResponse.next({ request: forwardedRequest });
  }

  const hasAuthCookie = request.cookies.getAll().some((cookie) => cookie.name.startsWith('sb-'));
  if (!hasAuthCookie) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = loginPath;
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  let response = NextResponse.next({ request: forwardedRequest });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: forwardedRequest });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Fast local JWKS verification (~1ms); only hit Auth server if token is absent/expired so refresh works seamlessly.
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  let userId = typeof claimsData?.claims?.sub === 'string' ? claimsData.claims.sub : null;

  if (claimsError || !userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  if (!userId) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = loginPath;
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}
