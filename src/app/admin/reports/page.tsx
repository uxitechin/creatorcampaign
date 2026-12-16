'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  TrendingUp,
  Download,
  Calendar,
  Users,
  Megaphone,
  FileCheck,
  BarChart3,
  CheckCircle2,
  PieChart,
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminReportsPage() {
  const { allUsers, campaigns, applications } = useApp();
  const [timeRange, setTimeRange] = useState<'30D' | '90D' | 'ALL'>('ALL');

  const creatorCount = allUsers.filter((u) => u.role === 'CREATOR').length;
  const publisherCount = allUsers.filter((u) => u.role === 'PUBLISHER').length;

  const paidCampaigns = campaigns.filter((c) => c.campaign_type === 'PAID').length;
  const barterCampaigns = campaigns.filter((c) => c.campaign_type === 'BARTER').length;
  const hybridCampaigns = campaigns.filter((c) => c.campaign_type === 'HYBRID').length;

  const totalSpendCommitted = applications
    .filter((a) => a.status === 'ACCEPTED')
    .reduce((sum, a) => sum + (a.creator_quote_price || a.snapshot_expected_price || 0), 0);

  const shortlistRate = applications.length > 0
    ? Math.round((applications.filter((a) => a.status === 'SHORTLISTED' || a.status === 'ACCEPTED').length / applications.length) * 100)
    : 0;

  const dealClosureRate = applications.length > 0
    ? Math.round((applications.filter((a) => a.status === 'ACCEPTED').length / applications.length) * 100)
    : 0;

  const handleExportReportCSV = () => {
    const headers = ['Metric Category', 'Metric Indicator', 'Current Value'];
    const rows = [
      ['Users', 'Total Registered Creators', creatorCount],
      ['Users', 'Total Registered Publishers', publisherCount],
      ['Campaigns', 'Total Active Campaigns', campaigns.filter((c) => c.status === 'ACTIVE').length],
      ['Campaigns', 'Paid Campaigns', paidCampaigns],
      ['Campaigns', 'Barter Campaigns', barterCampaigns],
      ['Campaigns', 'Hybrid Campaigns', hybridCampaigns],
      ['Applications', 'Total Applications Submitted', applications.length],
      ['Applications', 'Accepted Deals', applications.filter((a) => a.status === 'ACCEPTED').length],
      ['Finances', 'Total Committed Spend (INR)', totalSpendCommitted],
      ['Efficiency', 'Proposal Shortlist Rate (%)', `${shortlistRate}%`],
      ['Efficiency', 'Deal Closure Rate (%)', `${dealClosureRate}%`],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `platform_analytics_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Platform analytics report exported to CSV.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <TrendingUp className="h-3.5 w-3.5 text-purple-300" /> Operational Business Intelligence
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Reports & Platform Analytics</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Real data telemetry on user registration velocity, campaign spend distribution, and proposal conversion funnels.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportReportCSV}
          className="flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-xs font-bold text-white shadow-md shadow-purple-700/30 hover:bg-purple-600 transition-colors shrink-0"
        >
          <Download className="h-4 w-4" /> Export Analytics CSV
        </button>
      </div>

      {/* Conversion & Financial Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Total Committed Spend</span>
          <div className="text-3xl font-extrabold text-emerald-600">
            ₹{totalSpendCommitted.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500">Agreed honorariums across accepted creator deals</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Shortlist Conversion Rate</span>
          <div className="text-3xl font-extrabold text-indigo-600">{shortlistRate}%</div>
          <p className="text-[11px] text-slate-500">Submitted proposals vetted and shortlisted</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase">Deal Finalization Rate</span>
          <div className="text-3xl font-extrabold text-purple-700">{dealClosureRate}%</div>
          <p className="text-[11px] text-slate-500">Proposals finalized into active contracts</p>
        </div>
      </div>

      {/* Distribution Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Campaign Model Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <PieChart className="h-5 w-5 text-purple-700" /> Campaign Collaboration Types
          </h2>

          <div className="space-y-3 pt-2 text-xs">
            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>Paid Honors Only</span>
                <span className="text-emerald-600">{paidCampaigns} Campaigns</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${campaigns.length > 0 ? (paidCampaigns / campaigns.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>Hybrid (Gifts + Cash)</span>
                <span className="text-amber-600">{hybridCampaigns} Campaigns</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${campaigns.length > 0 ? (hybridCampaigns / campaigns.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>Barter Only</span>
                <span className="text-indigo-600">{barterCampaigns} Campaigns</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${campaigns.length > 0 ? (barterCampaigns / campaigns.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* User Ecosystem Growth */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-700" /> Platform Population Balance
          </h2>

          <div className="space-y-3 pt-2 text-xs">
            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>Content Creators</span>
                <span className="text-emerald-600">{creatorCount} Users</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${allUsers.length > 0 ? (creatorCount / allUsers.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-bold mb-1">
                <span>Brands, Agencies & Coordinators</span>
                <span className="text-indigo-600">{publisherCount} Publishers</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${allUsers.length > 0 ? (publisherCount / allUsers.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
