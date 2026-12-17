import React from 'react';
import { fetchOwnerCampaignsList } from '@/lib/owner-queries';
import { OwnerCampaignsClient } from '@/components/OwnerCampaignsClient';

export const dynamic = 'force-dynamic';

export default async function MyCampaignsPage() {
  const campaigns = await fetchOwnerCampaignsList();
  return <OwnerCampaignsClient campaigns={campaigns} />;
}
