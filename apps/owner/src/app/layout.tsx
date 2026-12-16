import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { isSupabaseConfigured } from '@promo/supabase';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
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
  const workspace = await fetchOwnerWorkspaceData();

  const ownerIdentity: OwnerShellIdentity | null = workspace.owner
    ? {
        ownerId: workspace.owner.id,
        userId: workspace.owner.userId,
        businessName: workspace.owner.businessName,
        fullName: workspace.owner.fullName,
        city: workspace.owner.city,
        unreadNotifications: workspace.notifications.filter((n) => !n.isRead).length,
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
