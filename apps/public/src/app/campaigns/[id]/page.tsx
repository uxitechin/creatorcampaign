import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchPublicCampaignById } from '@/lib/public-queries';
import { PublicRealtimeBridge } from '@/components/PublicRealtimeBridge';
import {
  LegoPressButton,
  formatBudgetModeLabel,
  formatBudgetSummary,
  formatPromotionLabel,
  formatShortDate,
} from '@promo/shared-ui';
import { CampaignBanner } from '@/components/CampaignBanner';
import {
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle2,
  Info,
  MapPin,
  Users,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CampaignDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { connected, campaign } = await fetchPublicCampaignById(id);

  if (!campaign) {
    notFound();
  }

  const availableSlots = Math.max(0, campaign.requiredInfluencerCount - campaign.filledSlots);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:pb-12 sm:px-6 lg:px-8 space-y-6">
      <PublicRealtimeBridge enabled={connected} />
      <Link
        href="/explore"
        className="clay-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore Campaigns
      </Link>

      <article className="clay-card p-5 sm:p-8 space-y-7">
        <CampaignBanner
          category={campaign.category}
          platform={campaign.platform}
          promotionType={campaign.promotionType}
          customPromotionType={campaign.customPromotionType}
          location={campaign.location}
        />

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#E7D9CD] pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
                {campaign.category}
              </span>
              <span className="rounded-full bg-[#FFF2E6] px-3 py-1 text-[11px] font-extrabold text-[#D94524]">
                {formatPromotionLabel(campaign.promotionType, campaign.customPromotionType)}
              </span>
              <span className="rounded-full bg-[#E5F9F1] px-3 py-1 text-[11px] font-extrabold text-[#0A7D53]">
                {formatBudgetModeLabel(campaign.budgetMode)}
              </span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A17]">
              {campaign.title}
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-bold text-[#665951]">
              Hosted by {campaign.businessName}
            </p>
          </div>

          <div className="clay-inset px-5 py-3.5 text-left md:text-right shrink-0">
            <span className="block text-[11px] font-bold text-[#665951]">
              {formatBudgetModeLabel(campaign.budgetMode)}
            </span>
            <span className="block text-2xl font-extrabold text-[#0A7D53]">
              {formatBudgetSummary(campaign)}
            </span>
          </div>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="clay-card-sm p-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <MapPin className="h-3.5 w-3.5 text-[#FF6B4A]" /> Location
            </span>
            <div className="mt-1 font-extrabold text-[#1F1A17]">{campaign.location}</div>
          </div>
          <div className="clay-card-sm p-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <Users className="h-3.5 w-3.5 text-[#0F9D6E]" /> Available Slots
            </span>
            <div className="mt-1 font-extrabold text-[#1F1A17]">
              {availableSlots} of {campaign.requiredInfluencerCount}
            </div>
          </div>
          <div className="clay-card-sm p-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <Calendar className="h-3.5 w-3.5 text-[#D97706]" /> Start Date
            </span>
            <div className="mt-1 font-extrabold text-[#1F1A17]">{formatShortDate(campaign.startDate)}</div>
          </div>
          <div className="clay-card-sm p-4">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#665951]">
              <Clock className="h-3.5 w-3.5 text-[#D94524]" /> Deadline
            </span>
            <div className="mt-1 font-extrabold text-[#1F1A17]">
              {formatShortDate(campaign.applicationDeadline)}
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
            Campaign Description
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#473D37] whitespace-pre-line">
            {campaign.description}
          </p>
        </div>

        {(campaign.requiredTimings || campaign.specialInstructions || campaign.additionalInformation) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {campaign.requiredTimings ? (
              <div className="clay-inset p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1F1A17]">
                  <Clock className="h-4 w-4 text-[#FF6B4A]" /> Required Timings &amp; Schedule
                </div>
                <p className="text-xs text-[#544942]">{campaign.requiredTimings}</p>
              </div>
            ) : null}

            {(campaign.specialInstructions || campaign.additionalInformation) ? (
              <div className="clay-inset p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1F1A17]">
                  <Info className="h-4 w-4 text-[#D95B26]" /> Special Instructions
                </div>
                {campaign.specialInstructions ? (
                  <p className="text-xs text-[#544942]">{campaign.specialInstructions}</p>
                ) : null}
                {campaign.additionalInformation ? (
                  <p className="text-[11px] text-[#665951]">Note: {campaign.additionalInformation}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {campaign.requirements && campaign.requirements.length > 0 ? (
          <div className="clay-inset p-5 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              Application Requirements ({campaign.requirements.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {campaign.requirements.map((req) => (
                <span
                  key={req.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1F1A17] ring-1 ring-[#E7D9CD]"
                >
                  {req.title}
                  {req.isRequired ? (
                    <span className="text-[#D94524]">*</span>
                  ) : (
                    <span className="text-[10px] font-semibold text-[#847267]">(Optional)</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* Desktop CTA Card */}
        <div className="clay-card-sm p-5 sm:p-6 hidden sm:flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#1F1A17]">
              <CheckCircle2 className="h-4 w-4 text-[#0F9D6E]" />
              {campaign.budgetMode === 'FIXED'
                ? `Fixed Payout: ${formatBudgetSummary(campaign)} (Acceptance required)`
                : campaign.budgetMode === 'NEGOTIABLE'
                ? `Negotiable Budget: ${formatBudgetSummary(campaign)} (Propose your fee)`
                : "Compensation will be determined based on the creator's social media audience and profile."}
            </div>
            <p className="text-xs text-[#665951]">
              No login required. Your submission goes directly to {campaign.businessName}.
            </p>
          </div>

          <LegoPressButton
            href={`/campaigns/${campaign.id}/apply`}
            size="md"
            className="shrink-0"
          >
            Interested
          </LegoPressButton>
        </div>
      </article>

      {/* Mobile Sticky Bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/90 bg-[#FAF2EA]/95 px-3.5 pt-3.5 pb-4 backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div>
            <span className="block text-[10px] font-bold text-[#665951]">
              {formatBudgetModeLabel(campaign.budgetMode)}
            </span>
            <span className="text-base font-extrabold text-[#0A7D53]">
              {formatBudgetSummary(campaign)}
            </span>
          </div>
          <LegoPressButton
            href={`/campaigns/${campaign.id}/apply`}
            size="md"
            className="flex-1"
          >
            Interested
          </LegoPressButton>
        </div>
      </div>
    </div>
  );
}
