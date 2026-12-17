import React from 'react';
import { fetchAdminCampaignsPageData } from '@/lib/admin-queries';
import { AdminApprovalsClient } from '@/components/AdminApprovalsClient';

export const dynamic = 'force-dynamic';

export default async function AdminApprovalsPage() {
  const campaigns = await fetchAdminCampaignsPageData();
  return <AdminApprovalsClient initialCampaigns={campaigns} />;
}
