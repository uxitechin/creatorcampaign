import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { isSupabaseConfigured } from '@promo/supabase';
import { fetchOwnerShellSummary } from '@/lib/owner-queries';
import { OwnerShell, type OwnerShellIdentity } from '@/components/OwnerShell';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'CREATORS CAMPAIGN Owner | Businesses Create. Creators Apply.',
  description:
    'Business Owner portal for CREATORS CAMPAIGN — create promotional campaigns and review incoming creator applications.',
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
