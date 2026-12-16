import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchOwnerCampaignDetail } from '@/lib/owner-queries';
import { OwnerActionButton, formatCompactNumber, formatCurrency, formatShortDate } from '@promo/shared-ui';
import { CampaignManageControl } from '@/components/CampaignManageControl';
import { ArrowLeft, Calendar, Clock, MapPin, Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function OwnerCampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { campaign, applications: apps } = await fetchOwnerCampaignDetail(id);
  if (!campaign) notFound();

  return (
    <div className="space-y-6">
      <Link href="/campaigns" className="clay-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Campaigns
      </Link>

      <div className="clay-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
              {campaign.status.replace('_', ' ')} · {campaign.category}
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1F1A17]">{campaign.title}</h1>
            <p className="mt-1 text-xs font-bold text-[#665951]">{campaign.businessName} · {campaign.platform} · {campaign.promotionType}</p>
          </div>
          <div className="flex flex-col sm:items-end gap-3 w-full sm:w-auto">
            <div className="clay-inset px-5 py-3 text-left sm:text-right">
              <span className="text-[10px] font-bold uppercase text-[#665951] block">Budget ({campaign.budgetMode})</span>
              <span className="text-xl font-extrabold text-[#0A7D53]">{formatCurrency(campaign.budget)}</span>
            </div>
            <CampaignManageControl
              campaignId={campaign.id}
              campaignTitle={campaign.title}
              currentStatus={campaign.status}
            />
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#473D37]">{campaign.description}</p>

        {campaign.status === 'REJECTED' && campaign.rejectionReason ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
            Moderation Note: {campaign.rejectionReason}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="clay-card p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[#665951] font-semibold"><MapPin className="h-3.5 w-3.5 text-[#FF6B4A]" /> Location</span>
            <div className="font-extrabold text-[#1F1A17]">{campaign.location}</div>
          </div>
          <div className="clay-card p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[#665951] font-semibold"><Calendar className="h-3.5 w-3.5 text-[#D97706]" /> Timeline</span>
            <div className="font-extrabold text-[#1F1A17]">Start {formatShortDate(campaign.startDate)} · Due {formatShortDate(campaign.applicationDeadline)}</div>
          </div>
          <div className="clay-card p-4 space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[#665951] font-semibold"><Clock className="h-3.5 w-3.5 text-[#0F9D6E]" /> Timings</span>
            <div className="font-extrabold text-[#1F1A17]">{campaign.requiredTimings}</div>
          </div>
        </div>
      </div>

      <div className="clay-panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-[#1F1A17] flex items-center gap-2">
            <Users className="h-4 w-4 text-[#D94524]" /> Campaign Applicants ({apps.length})
          </h2>
          <OwnerActionButton
            href="/influencers/interested"
            icon={<Users className="h-3.5 w-3.5 text-white" />}
            size="sm"
            className="w-full sm:w-auto"
          >
            View Applications
          </OwnerActionButton>
        </div>

        {apps.length === 0 ? (
          <p className="text-xs text-[#665951]">No applications recorded for this campaign yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {apps.map((app) => (
              <div key={app.id} className="clay-card p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-[#1F1A17] text-sm">{app.fullName}</div>
                  <div className="text-xs text-[#544942]">
                    IG {formatCompactNumber(app.instagramFollowers)} · YT {formatCompactNumber(app.youtubeSubscribers)} · {app.location}
                  </div>
                </div>
                <span className="rounded-full bg-[#FFE6D9] px-2.5 py-1 text-[10px] font-extrabold text-[#C93B1B]">
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
