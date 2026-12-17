import React from 'react';
import { fetchAdminCampaignsPageData } from '@/lib/admin-queries';
import { AdminCampaignsClient } from '@/components/AdminCampaignsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCampaignsPage() {
  const campaigns = await fetchAdminCampaignsPageData();
  return <AdminCampaignsClient initialCampaigns={campaigns} />;
}
