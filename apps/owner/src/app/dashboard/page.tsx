import React from 'react';
import Link from 'next/link';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { OwnerActionButton, formatCompactNumber, formatCurrency } from '@promo/shared-ui';
import { PlusCircle, Megaphone, Users, CheckCircle2, Award, BarChart3, Bell } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function OwnerDashboardPage() {
  const { owner, campaigns: myCampaigns, applications: myApps } = await fetchOwnerWorkspaceData();

  const publishedCount = myCampaigns.filter((c) => c.status === 'PUBLISHED').length;
  const selectedCount = myApps.filter((a) => a.status === 'ACCEPTED').length;
  const completedCount = myCampaigns.filter((c) => c.status === 'COMPLETED').length;
  const newSubmissionsCount = myApps.filter((a) => a.status === 'SUBMITTED').length;
  const committedBudget = myApps
    .filter((a) => a.status === 'ACCEPTED')
    .reduce((sum, a) => sum + (a.expectedCharges || a.campaignBudget), 0);

  const chartBars = [
    { label: 'Draft', count: myCampaigns.filter((c) => c.status === 'DRAFT').length, color: 'from-[#9A897E] to-[#75665D]' },
    { label: 'Pending', count: myCampaigns.filter((c) => c.status === 'PENDING_APPROVAL').length, color: 'from-[#F59E0B] to-[#D97706]' },
    { label: 'Published', count: publishedCount, color: 'from-[#FF7D45] to-[#E84D2B]' },
    { label: 'Completed', count: completedCount, color: 'from-[#10B981] to-[#059669]' },
  ];
  const maxBar = Math.max(1, ...chartBars.map((b) => b.count));

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="clay-panel p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
              {owner ? `${owner.businessType} · ${owner.businessName}` : 'Business Owner'}
            </span>
            {newSubmissionsCount > 0 ? (
              <Link
                href="/influencers/interested"
                className="inline-flex items-center gap-1 rounded-full bg-[#E5F9F1] px-3 py-1 text-[11px] font-extrabold text-[#0A7D53]"
              >
                <Bell className="h-3 w-3" /> {newSubmissionsCount} new application{newSubmissionsCount === 1 ? '' : 's'}
              </Link>
            ) : null}
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A17]">
            Business Owner Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#665951]">
            Manage your promotional campaigns, review incoming influencer applications, and track selected creators.
          </p>
        </div>

        <OwnerActionButton
          href="/campaigns/new"
          icon={<PlusCircle className="h-3.5 w-3.5 text-white" />}
          size="md"
          className="w-full sm:w-auto shrink-0"
        >
          Create Campaign
        </OwnerActionButton>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/campaigns" className="clay-card p-5 hover:-translate-y-0.5 transition-transform">
          <div className="flex items-start justify-between gap-2 text-xs font-bold text-[#665951]">
            <span>Published Campaigns</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFE6D9] text-[#D94524]">
              <Megaphone className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1F1A17]">{publishedCount}</div>
          <div className="mt-1 text-[11px] font-bold text-[#D94524]">{myCampaigns.length} total campaigns</div>
        </Link>

        <Link href="/influencers/interested" className="clay-card p-5 hover:-translate-y-0.5 transition-transform">
          <div className="flex items-start justify-between gap-2 text-xs font-bold text-[#665951]">
            <span>Interested Influencers</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E3] text-[#D95B26]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1F1A17]">{myApps.length}</div>
          <div className="mt-1 text-[11px] font-semibold text-[#665951]">Incoming &amp; reviewed</div>
        </Link>

        <Link href="/influencers/selected" className="clay-card p-5 hover:-translate-y-0.5 transition-transform">
          <div className="flex items-start justify-between gap-2 text-xs font-bold text-[#665951]">
            <span>Selected Influencers</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E5F9F1] text-[#0A7D53]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#0A7D53]">{selectedCount}</div>
          <div className="mt-1 text-[11px] font-semibold text-[#665951]">Committed: {formatCurrency(committedBudget)}</div>
        </Link>

        <Link href="/promotions/completed" className="clay-card p-5 hover:-translate-y-0.5 transition-transform">
          <div className="flex items-start justify-between gap-2 text-xs font-bold text-[#665951]">
            <span>Completed Promotions</span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF3DC] text-[#B45309]">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#1F1A17]">{completedCount}</div>
          <div className="mt-1 text-[11px] font-semibold text-[#665951]">Verified wrap-ups</div>
        </Link>
      </div>

      {/* Chart & Recent Interested Influencers */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 clay-panel p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#1F1A17]">
              <BarChart3 className="h-4 w-4 text-[#D94524]" /> Campaign Lifecycle Breakdown
            </div>
            <p className="mt-1 text-xs text-[#665951]">Distribution across approval &amp; completion stages</p>
          </div>

          <div className="mt-6 grid grid-cols-4 gap-3 items-end h-44 pt-4">
            {chartBars.map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-extrabold text-[#1F1A17]">{bar.count}</span>
                <div className="clay-inset w-full flex items-end justify-center h-28 p-1.5">
                  <div
                    className={`w-full rounded-lg bg-gradient-to-t ${bar.color}`}
                    style={{ height: `${Math.max(16, Math.round((bar.count / maxBar) * 100))}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-[#544942]">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 clay-panel p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#1F1A17]">Recent Interested Influencers</h2>
              <p className="text-xs text-[#665951]">Latest applications submitted to your campaigns</p>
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

          {myApps.length === 0 ? (
            <div className="clay-inset p-8 text-center text-xs text-[#665951]">
              No applications received yet. Create and publish a campaign to start receiving direct creator applications.
            </div>
          ) : (
            <div className="space-y-3">
              {myApps.slice(0, 6).map((app) => (
                <div key={app.id} className="clay-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#1F1A17]">{app.fullName}</span>
                      <span className="rounded-full bg-[#FFE6D9] px-2.5 py-0.5 text-[10px] font-extrabold text-[#C93B1B]">
                        {app.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#544942]">
                      {app.campaignTitle} · {app.location}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[#75665D]">
                      IG: {formatCompactNumber(app.instagramFollowers)} · YT: {formatCompactNumber(app.youtubeSubscribers)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7D9CD]">
                    <div className="sm:text-right">
                      <div className="text-xs font-extrabold text-[#0A7D53]">
                        {formatCurrency(app.expectedCharges ?? app.campaignBudget)}
                      </div>
                      <div className="text-[10px] font-semibold text-[#665951]">
                        {app.budgetAccepted ? 'Budget Accepted' : 'Proposed'}
                      </div>
                    </div>
                    <Link
                      href="/influencers/interested"
                      className="clay-btn-secondary px-3.5 py-2 text-xs font-bold"
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
