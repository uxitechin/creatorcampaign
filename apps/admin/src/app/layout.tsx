import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { isSupabaseConfigured } from '@promo/supabase';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { AdminShell } from '@/components/AdminShell';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'CREATORS CAMPAIGN Admin | Platform Governance',
  description:
    'Admin governance portal for CREATORS CAMPAIGN — approve campaigns, manage business owners, and monitor creator applications.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseConnected = isSupabaseConfigured();
  const data = await fetchAdminWorkspaceData();
  const pendingApprovalsCount = data.campaigns.filter(
    (c) => c.status === 'PENDING_APPROVAL'
  ).length;

  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-indigo-600 selection:text-white">
        <AdminShell
          isConfigured={supabaseConnected}
          adminName={data.adminName}
          adminEmail={data.adminEmail}
          pendingApprovalsCount={pendingApprovalsCount}
        >
          {children}
        </AdminShell>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
