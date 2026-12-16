import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { formatCurrency, formatShortDate } from '@promo/shared-ui';
import { Award, CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CompletedPromotionsPage() {
  const { campaigns } = await fetchOwnerWorkspaceData();
  const completed = campaigns.filter((c) => c.status === 'COMPLETED');

  return (
    <div className="space-y-6">
      <div className="clay-panel p-6">
        <h1 className="text-2xl font-extrabold text-[#1F1A17]">Completed Promotions</h1>
        <p className="mt-1 text-xs text-[#665951]">
          Archive of completed promotional campaigns and fulfilled creator slots.
        </p>
      </div>

      {completed.length === 0 ? (
        <div className="clay-card p-12 text-center text-xs font-semibold text-[#665951]">
          No completed promotions yet. Finished campaigns can be marked completed inside Campaign Details.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {completed.map((camp) => (
            <div key={camp.id} className="clay-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9F1] px-3 py-1 text-[11px] font-extrabold text-[#0A7D53]">
                  <Award className="h-3.5 w-3.5" /> COMPLETED
                </span>
                <span className="text-xs font-semibold text-[#665951]">{formatShortDate(camp.startDate)}</span>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#1F1A17]">{camp.title}</h2>
                <p className="mt-1 text-xs text-[#544942]">{camp.description}</p>
              </div>

              <div className="clay-inset grid grid-cols-3 gap-3 p-3.5 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-[#665951] block">Payout / Creator</span>
                  <strong className="text-[#0A7D53]">{formatCurrency(camp.budget)}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-[#665951] block">Filled Slots</span>
                  <strong className="text-[#1F1A17]">{camp.filledSlots}/{camp.requiredInfluencerCount}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-[#665951] block">Applications</span>
                  <strong className="text-[#1F1A17]">{camp.applicationsCount}</strong>
                </div>
              </div>

              {camp.specialInstructions ? (
                <div className="flex items-center gap-2 text-xs font-bold text-[#0A7D53]">
                  <CheckCircle2 className="h-4 w-4" /> {camp.specialInstructions}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
