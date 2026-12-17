'use client';

import React, { useState } from 'react';
import type { Campaign, CampaignStatus } from '@promo/shared-types';
import {
  BrandMark,
  OwnerActionButton,
  formatBudgetSummary,
  formatPromotionLabel,
  formatShortDate,
} from '@promo/shared-ui';
import { PlusCircle, Eye, Users } from 'lucide-react';

const STATUS_TABS: Array<{ key: 'ALL' | CampaignStatus; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'DRAFT', label: 'Draft' },
  { key: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CLOSED', label: 'Closed' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function OwnerCampaignsClient({ campaigns }: { campaigns: Campaign[] }) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | CampaignStatus>('ALL');

  const filtered =
    statusFilter === 'ALL' ? campaigns : campaigns.filter((c) => c.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="clay-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1F1A17]">My Campaigns</h1>
          <p className="mt-1 text-xs text-[#665951]">
            Manage only your own business campaigns across every lifecycle status.
          </p>
        </div>
        <OwnerActionButton
          href="/campaigns/new"
          icon={<PlusCircle className="h-3.5 w-3.5 text-white" />}
          size="sm"
          className="w-full sm:w-auto shrink-0"
        >
          Create Campaign
        </OwnerActionButton>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              statusFilter === tab.key
                ? 'bg-[#FFE6D9] text-[#C93B1B] border border-[#FFCEB8]'
                : 'clay-btn-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="clay-card p-12 text-center text-xs font-semibold text-[#665951] space-y-3">
          <div className="flex justify-center">
            <BrandMark size="md" variant="full" />
          </div>
          <p>
            {campaigns.length === 0
              ? 'You have not created any campaigns yet. Click Create Campaign to submit your first brief.'
              : `No campaigns in the ${statusFilter.replace('_', ' ')} status.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((camp) => (
            <div key={camp.id} className="clay-card p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
                    {camp.platform} · {formatPromotionLabel(camp.promotionType, camp.customPromotionType)}
                  </span>
                  <span className="rounded-full bg-[#E5F9F1] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0A7D53]">
                    {camp.status.replace('_', ' ')}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-extrabold text-[#1F1A17]">{camp.title}</h2>
                <p className="mt-1 text-xs text-[#544942] line-clamp-2">{camp.description}</p>

                <div className="clay-inset mt-4 grid grid-cols-3 gap-2 p-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-[#665951] block">Budget</span>
                    <strong className="text-[#0A7D53]">{formatBudgetSummary(camp)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#665951] block">Slots</span>
                    <strong className="text-[#1F1A17]">{camp.filledSlots}/{camp.requiredInfluencerCount}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#665951] block">Deadline</span>
                    <strong className="text-[#1F1A17]">{formatShortDate(camp.applicationDeadline)}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7D9CD]">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D94524]">
                  <Users className="h-3.5 w-3.5" /> {camp.applicationsCount} Applications
                </span>
                <OwnerActionButton
                  href={`/campaigns/${camp.id}`}
                  icon={<Eye className="h-3.5 w-3.5 text-white" />}
                  size="sm"
                  className="w-full sm:w-auto"
                >
                  View Campaign Details
                </OwnerActionButton>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
