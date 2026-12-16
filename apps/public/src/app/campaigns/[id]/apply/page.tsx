import React from 'react';
import Link from 'next/link';
import { fetchPublicCampaignById } from '@/lib/public-queries';
import { CampaignApplyForm } from '@/components/CampaignApplyForm';

export const dynamic = 'force-dynamic';

export default async function InterestedApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { campaign } = await fetchPublicCampaignById(id);

  if (!campaign) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="clay-card p-10">
          <h1 className="text-2xl font-extrabold text-[#1F1A17]">Campaign not found</h1>
          <p className="mt-2 text-xs text-[#665951]">
            This campaign may have closed or is no longer accepting creator applications.
          </p>
          <Link href="/explore" className="clay-btn-primary mt-6 inline-flex px-5 py-2.5 text-xs font-bold">
            Return to Explore
          </Link>
        </div>
      </div>
    );
  }

  return <CampaignApplyForm campaign={campaign} />;
}
