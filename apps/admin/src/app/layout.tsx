import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Toaster } from 'sonner';
import { isSupabaseConfigured } from '@promo/supabase';
import { resolvePortalAuthResolution } from '@promo/supabase/admin';
import { fetchAdminShellSummary } from '@/lib/admin-queries';
import { AdminShell } from '@/components/AdminShell';
import './globals.css';

const ADMIN_AUTH_PATHS = new Set(['/admin/login', '/login', '/reset-password', '/auth/callback']);

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: '#F15A24',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://admincreatorcampaign.vercel.app'
  ),
  title: 'Creators Campaign | Admin Portal',
  description:
    'Admin governance portal for CREATORS CAMPAIGN — approve campaigns, manage business owners, and monitor creator applications.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/favicon.ico'],
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'Creators Campaign | Admin Portal',
    description:
      'Admin governance portal for CREATORS CAMPAIGN — approve campaigns, manage business owners, and monitor creator applications.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CREATORS CAMPAIGN Admin Portal' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Creators Campaign | Admin Portal',
    description:
      'Admin governance portal for CREATORS CAMPAIGN — approve campaigns, manage business owners, and monitor creator applications.',
    images: ['/og-image.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseConnected = isSupabaseConfigured();
  const headerStore = await headers();
  const pathname = headerStore.get('x-portal-pathname') ?? '';
  const isPublicAuthPath = ADMIN_AUTH_PATHS.has(pathname);

  if (supabaseConnected && !isPublicAuthPath && pathname !== '') {
    const resolution = await resolvePortalAuthResolution('ADMIN');
    if (resolution.status === 'unauthenticated') {
      redirect('/admin/login');
    }
    if (resolution.status === 'unauthorized') {
      redirect('/admin/login?error=unauthorized');
    }
  }

  const data = isPublicAuthPath
    ? {
        connected: supabaseConnected,
        authenticated: false,
        adminEmail: null,
        adminName: null,
        pendingApprovalsCount: 0,
      }
    : await fetchAdminShellSummary();

  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-indigo-600 selection:text-white">
        <AdminShell
          isConfigured={supabaseConnected}
          adminName={data.adminName}
          adminEmail={data.adminEmail}
          pendingApprovalsCount={data.pendingApprovalsCount}
        >
          {children}
        </AdminShell>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
