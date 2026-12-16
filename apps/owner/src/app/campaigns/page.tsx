import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { OwnerCampaignsClient } from '@/components/OwnerCampaignsClient';

export const dynamic = 'force-dynamic';

export default async function MyCampaignsPage() {
  const { campaigns } = await fetchOwnerWorkspaceData();
  return <OwnerCampaignsClient campaigns={campaigns} />;
}
