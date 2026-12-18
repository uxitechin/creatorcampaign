import type { NextRequest } from 'next/server';
import { handlePortalProxy } from '@promo/supabase/proxy';

const PUBLIC_PATHS = new Set([
  '/owner/login',
  '/owner/register',
  '/owner/onboarding',
  '/login',
  '/register',
  '/reset-password',
  '/auth/callback',
]);

export async function proxy(request: NextRequest) {
  return handlePortalProxy(request, {
    requiredRole: 'OWNER',
    loginPath: '/owner/login',
    publicPaths: PUBLIC_PATHS,
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)'],
};
