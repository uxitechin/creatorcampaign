import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { InterestedInfluencersClient } from '@/components/InterestedInfluencersClient';

export const dynamic = 'force-dynamic';

export default async function InterestedInfluencersPage() {
  const { applications } = await fetchOwnerWorkspaceData();
  return <InterestedInfluencersClient initialApplications={applications} />;
}
