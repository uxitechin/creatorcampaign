import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { CreateCampaignClient } from '@/components/CreateCampaignClient';

export const dynamic = 'force-dynamic';

export default async function CreateCampaignPage() {
  const { owner, categories, defaultStartDate, defaultDeadline } =
    await fetchOwnerWorkspaceData();

  return (
    <CreateCampaignClient
      defaultBusinessName={owner?.businessName || ''}
      categories={categories}
      defaultStartDate={defaultStartDate}
      defaultDeadline={defaultDeadline}
    />
  );
}
