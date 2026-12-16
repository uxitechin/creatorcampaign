import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_CREATOR_PATHS = new Set(['/creator/login', '/creator/register', '/creator/explore']);
const PUBLIC_PUBLISHER_PATHS = new Set(['/publisher/login', '/publisher/register']);
const PUBLIC_ADMIN_PATHS = new Set(['/admin/login']);

function isCreatorProtected(pathname: string) {
  return (pathname === '/creator' || pathname.startsWith('/creator/')) && !PUBLIC_CREATOR_PATHS.has(pathname);
}

function isPublisherProtected(pathname: string) {
  return (pathname === '/publisher' || pathname.startsWith('/publisher/')) && !PUBLIC_PUBLISHER_PATHS.has(pathname);
}

function isAdminProtected(pathname: string) {
  return (pathname === '/admin' || pathname.startsWith('/admin/')) && !PUBLIC_ADMIN_PATHS.has(pathname);
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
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

  const { pathname } = request.nextUrl;
  const needsCreator = isCreatorProtected(pathname);
  const needsPublisher = isPublisherProtected(pathname);
  const needsAdmin = isAdminProtected(pathname);

  if (!needsCreator && !needsPublisher && !needsAdmin) {
    return response;
  }

  if (!user) {
    const loginPath = needsAdmin
      ? '/admin/login'
      : needsPublisher
      ? '/publisher/login'
      : '/creator/login';
    const url = request.nextUrl.clone();
    url.pathname = loginPath;
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active, is_suspended')
    .eq('id', user.id)
    .maybeSingle();

  const role = profile?.role;

  if (profile && (profile.is_suspended || profile.is_active === false)) {
    const url = request.nextUrl.clone();
    url.pathname = '/creator/login';
    url.searchParams.set('error', 'suspended');
    return NextResponse.redirect(url);
  }

  if (needsAdmin && role !== 'SUPER_ADMIN') {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }

  if (needsPublisher && role !== 'PUBLISHER' && role !== 'SUPER_ADMIN') {
    const url = request.nextUrl.clone();
    url.pathname = '/publisher/login';
    return NextResponse.redirect(url);
  }

  if (needsCreator && role !== 'CREATOR' && role !== 'SUPER_ADMIN') {
    const url = request.nextUrl.clone();
    url.pathname = '/creator/login';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
