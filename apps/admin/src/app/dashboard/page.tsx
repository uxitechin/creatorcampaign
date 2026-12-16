import React from 'react';
import Link from 'next/link';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { formatCurrency, formatShortDate } from '@promo/shared-ui';
import { Building2, Megaphone, CheckSquare, FileText, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const { owners, campaigns, applications } = await fetchAdminWorkspaceData();
  const activeOwners = owners.filter((o) => o.isActive).length;
  const pendingCampaigns = campaigns.filter((c) => c.status === 'PENDING_APPROVAL');
  const publishedCampaigns = campaigns.filter((c) => c.status === 'PUBLISHED').length;

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full bg-indigo-600/15 px-3 py-1 text-[11px] font-extrabold text-indigo-800">
            Platform Control Center
          </span>
          <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Executive Governance Dashboard
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-600">
            Monitor registered business owners, pending campaign approvals, and marketplace application activity.
          </p>
        </div>

        <Link href="/approvals" className="neu-btn-primary inline-flex items-center gap-2 px-5 py-3 text-xs w-fit">
          Review Approvals ({pendingCampaigns.length}) <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <Link href="/owners" className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Business Owners</span>
            <Building2 className="h-4 w-4 text-indigo-700" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{owners.length}</div>
          <div className="text-[11px] font-semibold text-emerald-700">{activeOwners} active accounts</div>
        </Link>

        <Link href="/campaigns" className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Total Campaigns</span>
            <Megaphone className="h-4 w-4 text-indigo-700" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{campaigns.length}</div>
          <div className="text-[11px] font-semibold text-indigo-700">{publishedCampaigns} live published</div>
        </Link>

        <Link href="/approvals" className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Pending Approvals</span>
            <CheckSquare className="h-4 w-4 text-amber-700" />
          </div>
          <div className="text-3xl font-extrabold text-amber-700">{pendingCampaigns.length}</div>
          <div className="text-[11px] font-semibold text-slate-600">Awaiting moderation</div>
        </Link>

        <Link href="/applications" className="neu-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Applications</span>
            <FileText className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{applications.length}</div>
          <div className="text-[11px] font-semibold text-emerald-700">
            {applications.filter((a) => a.status === 'ACCEPTED').length} accepted deals
          </div>
        </Link>
      </div>

      {/* Pending Queue + Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neu-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Pending Campaign Approvals</h2>
            <Link href="/approvals" className="text-xs font-bold text-indigo-700 hover:underline">
              Open Queue →
            </Link>
          </div>
          {pendingCampaigns.length === 0 ? (
            <div className="neu-inset p-6 text-center text-xs text-slate-600">
              All submitted campaigns have been reviewed.
            </div>
          ) : (
            pendingCampaigns.map((camp) => (
              <div key={camp.id} className="neu-card p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-extrabold text-sm text-slate-900">{camp.title}</div>
                  <div className="text-xs text-slate-600">
                    {camp.businessName} · {camp.platform} · {formatCurrency(camp.budget)}
                  </div>
                </div>
                <Link href="/approvals" className="neu-btn-primary px-4 py-2 text-xs shrink-0">
                  Inspect
                </Link>
              </div>
            ))
          )}
        </div>

        <div className="neu-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Recent Applications</h2>
            <Link href="/applications" className="text-xs font-bold text-indigo-700 hover:underline">
              View All →
            </Link>
          </div>
          {applications.length === 0 ? (
            <div className="neu-inset p-6 text-center text-xs text-slate-600">
              No creator applications submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 5).map((app) => (
                <div key={app.id} className="neu-card p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">{app.fullName}</div>
                    <div className="text-slate-600">{app.campaignTitle}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-indigo-700">{app.status}</div>
                    <div className="text-[11px] text-slate-500">{formatShortDate(app.submittedAt)}</div>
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
