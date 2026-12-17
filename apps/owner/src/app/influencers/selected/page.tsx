import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { OwnerActionButton, formatBudgetModeLabel, formatCompactNumber, formatCurrency } from '@promo/shared-ui';
import { CheckCircle2, Mail, Phone, ExternalLink, Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function SelectedInfluencersPage() {
  const { applications } = await fetchOwnerWorkspaceData();
  const selected = applications.filter((a) => a.status === 'ACCEPTED');

  return (
    <div className="space-y-6">
      <div className="clay-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1F1A17]">Selected Influencers</h1>
          <p className="mt-1 text-xs text-[#665951]">
            Only accepted influencer applications appear here for coordination and deliverables tracking.
          </p>
        </div>
        <OwnerActionButton
          href="/influencers/interested"
          icon={<Users className="h-3.5 w-3.5 text-white" />}
          size="sm"
          className="w-full sm:w-auto shrink-0"
        >
          View Applications
        </OwnerActionButton>
      </div>

      {selected.length === 0 ? (
        <div className="clay-card p-12 text-center text-xs font-semibold text-[#665951]">
          No influencers accepted yet. Review applications in Interested Influencers to select creators.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {selected.map((app) => (
            <div key={app.id} className="clay-card p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9F1] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0A7D53]">
                    <CheckCircle2 className="h-3 w-3" /> ACCEPTED
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-[#1F1A17]">{app.fullName}</h2>
                  <p className="text-xs font-semibold text-[#665951]">{app.campaignTitle} · {app.location}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-[#665951] block">
                    {app.budgetMode === 'PROFILE_BASED' ? formatBudgetModeLabel(app.budgetMode) : 'Agreed Rate'}
                  </span>
                  <strong className="text-lg font-extrabold text-[#0A7D53]">
                    {app.budgetMode === 'PROFILE_BASED' && !app.expectedCharges
                      ? 'Profile-Based'
                      : formatCurrency(app.expectedCharges ?? app.campaignBudget)}
                  </strong>
                </div>
              </div>

              <div className="clay-inset grid grid-cols-2 gap-3 p-3 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-[#665951] block">Instagram</span>
                  <strong className="text-[#1F1A17]">{formatCompactNumber(app.instagramFollowers)}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-[#665951] block">YouTube</span>
                  <strong className="text-[#1F1A17]">{formatCompactNumber(app.youtubeSubscribers)}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#D94524] pt-2 border-t border-[#E7D9CD]">
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {app.mobileNumber}</span>
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {app.email}</span>
                {app.instagramUrl ? (
                  <a href={app.instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                    Social <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
