import React from 'react';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { AdminCampaignsClient } from '@/components/AdminCampaignsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCampaignsPage() {
  const { campaigns } = await fetchAdminWorkspaceData();
  return <AdminCampaignsClient initialCampaigns={campaigns} />;
}
