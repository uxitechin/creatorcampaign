import React from 'react';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { AdminApprovalsClient } from '@/components/AdminApprovalsClient';

export const dynamic = 'force-dynamic';

export default async function AdminApprovalsPage() {
  const { campaigns } = await fetchAdminWorkspaceData();
  return <AdminApprovalsClient initialCampaigns={campaigns} />;
}
