import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import { isSupabaseConfigured } from '@promo/supabase';
import { fetchOwnerShellSummary } from '@/lib/owner-queries';
import { OwnerShell, type OwnerShellIdentity } from '@/components/OwnerShell';
import './globals.css';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: '#F15A24',
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://ownercreatorcampaign.vercel.app'
  ),
  title: 'Creators Campaign | Business Owner',
  description:
    'Business Owner portal for CREATORS CAMPAIGN — create promotional campaigns and review incoming creator applications.',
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
    title: 'Creators Campaign | Business Owner',
    description:
      'Business Owner portal for CREATORS CAMPAIGN — create promotional campaigns and review incoming creator applications.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CREATORS CAMPAIGN Business Owner' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Creators Campaign | Business Owner',
    description:
      'Business Owner portal for CREATORS CAMPAIGN — create promotional campaigns and review incoming creator applications.',
    images: ['/og-image.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseConnected = isSupabaseConfigured();
  const shell = await fetchOwnerShellSummary();

  const ownerIdentity: OwnerShellIdentity | null = shell
    ? {
        ownerId: shell.ownerId,
        userId: shell.userId,
        businessName: shell.businessName,
        fullName: shell.fullName,
        city: shell.city,
        unreadNotifications: shell.unreadNotifications,
      }
    : null;

  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-[#FF6B4A] selection:text-white">
        <OwnerShell isConfigured={supabaseConnected} ownerIdentity={ownerIdentity}>
          {children}
        </OwnerShell>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
