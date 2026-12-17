import React from 'react';
import { fetchOwnerCreateCampaignData } from '@/lib/owner-queries';
import { CreateCampaignClient } from '@/components/CreateCampaignClient';

export const dynamic = 'force-dynamic';

export default async function CreateCampaignPage() {
  const { businessName, categories, defaultStartDate, defaultDeadline } =
    await fetchOwnerCreateCampaignData();

  return (
    <CreateCampaignClient
      defaultBusinessName={businessName}
      categories={categories}
      defaultStartDate={defaultStartDate}
      defaultDeadline={defaultDeadline}
    />
  );
}
