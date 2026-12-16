import React, { Suspense } from 'react';
import { fetchPublicMarketplaceData } from '@/lib/public-queries';
import { ExploreCampaignsClient } from '@/components/ExploreCampaignsClient';

export const dynamic = 'force-dynamic';

export default async function ExploreCampaignsPage() {
  const { connected, campaigns, categories } = await fetchPublicMarketplaceData();

  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-[#6E6159]">Loading campaigns...</div>}>
      <ExploreCampaignsClient
        initialCampaigns={campaigns}
        initialCategories={categories}
        connected={connected}
      />
    </Suspense>
  );
}
