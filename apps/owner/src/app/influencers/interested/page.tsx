import React from 'react';
import { fetchOwnerApplicationsList } from '@/lib/owner-queries';
import { InterestedInfluencersClient } from '@/components/InterestedInfluencersClient';

export const dynamic = 'force-dynamic';

export default async function InterestedInfluencersPage() {
  const applications = await fetchOwnerApplicationsList();
  return <InterestedInfluencersClient initialApplications={applications} />;
}
