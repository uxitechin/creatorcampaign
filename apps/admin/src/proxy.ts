import type { NextRequest } from 'next/server';
import { handlePortalProxy } from '@promo/supabase/proxy';

const PUBLIC_PATHS = new Set(['/admin/login', '/login', '/reset-password', '/auth/callback']);

export async function proxy(request: NextRequest) {
  return handlePortalProxy(request, {
    requiredRole: 'ADMIN',
    loginPath: '/admin/login',
    publicPaths: PUBLIC_PATHS,
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)'],
};
