import React from 'react';
import Link from 'next/link';
import type { Campaign } from '@promo/shared-types';
import {
  LegoPressButton,
  formatBudgetModeLabel,
  formatBudgetSummary,
  formatShortDate,
} from '@promo/shared-ui';
import { CampaignBanner } from './CampaignBanner';
import { Calendar, Users } from 'lucide-react';

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const availableSlots = Math.max(0, campaign.requiredInfluencerCount - campaign.filledSlots);

  return (
    <article className="clay-card flex flex-col justify-between p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-1">
      <div>
        <CampaignBanner
          category={campaign.category}
          platform={campaign.platform}
          promotionType={campaign.promotionType}
          customPromotionType={campaign.customPromotionType}
          location={campaign.location}
          compact
        />

        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold tracking-tight text-[#1F1A17] line-clamp-2">
              {campaign.title}
            </h3>
            <p className="mt-1 text-xs font-bold text-[#75665D]">
              By {campaign.businessName}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="block text-base font-extrabold text-[#0A7D53]">
              {formatBudgetSummary(campaign)}
            </span>
            <span className="block text-[10px] font-extrabold uppercase text-[#665951]">
              {formatBudgetModeLabel(campaign.budgetMode)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#544942] line-clamp-2">
          {campaign.description}
        </p>

        <div className="clay-inset mt-4 grid grid-cols-2 gap-3 p-3.5 text-xs">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <Calendar className="h-3.5 w-3.5 text-[#D94524]" /> Deadline
            </span>
            <div className="mt-0.5 font-bold text-[#1F1A17]">
              {formatShortDate(campaign.applicationDeadline)}
            </div>
          </div>

          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <Users className="h-3.5 w-3.5 text-[#0F9D6E]" /> Open Slots
            </span>
            <div className="mt-0.5 font-bold text-[#1F1A17]">
              {availableSlots} of {campaign.requiredInfluencerCount}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2.5 pt-2">
        <LegoPressButton
          href={`/campaigns/${campaign.id}/apply`}
          size="sm"
          className="flex-1"
        >
          Interested
        </LegoPressButton>
        <Link
          href={`/campaigns/${campaign.id}`}
          className="clay-btn-secondary mt-[7px] mb-[8px] inline-flex min-h-[48px] items-center justify-center px-4 py-3 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B4A]"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
