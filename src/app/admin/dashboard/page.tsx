'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  ShieldCheck,
  Users,
  Building2,
  Megaphone,
  FileCheck,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  ArrowRight,
  Filter,
  Calendar,
  Clock,
  Sparkles,
  ExternalLink,
  Shield,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminDashboardPage() {
  const {
    campaigns,
    applications,
    allUsers,
    allCreators,
    moderationReports,
    auditLogs,
    approveCampaign,
    rejectCampaign,
    updateCampaignStatus,
  } = useApp();

  const [dateFilter, setDateFilter] = useState<'7D' | '30D' | '90D' | 'ALL'>('ALL');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Creator counts
  const creatorUsers = allUsers.filter((u) => u.role === 'CREATOR');
  const totalCreators = creatorUsers.length;
  const activeCreators = creatorUsers.filter((u) => !u.is_suspended && u.is_active).length;
  const suspendedCreators = creatorUsers.filter((u) => u.is_suspended).length;

  // Publisher counts
  const publisherUsers = allUsers.filter((u) => u.role === 'PUBLISHER');
  const totalPublishers = publisherUsers.length;
  const activePublishers = publisherUsers.filter((u) => !u.is_suspended && u.is_active).length;

  // Campaign counts
  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'ACTIVE').length;
  const pendingReviewCampaigns = campaigns.filter(
    (c) => c.status === 'PENDING_APPROVAL' || c.moderation_status === 'PENDING_REVIEW'
  ).length;
  const pausedCampaigns = campaigns.filter((c) => c.status === 'PAUSED').length;
  const closedCampaigns = campaigns.filter((c) => c.status === 'CLOSED').length;

  // Applications counts
  const totalApplications = applications.length;
  const shortlistedApps = applications.filter((a) => a.status === 'SHORTLISTED').length;
  const acceptedApps = applications.filter((a) => a.status === 'ACCEPTED').length;
  const underReviewApps = applications.filter((a) => a.status === 'UNDER_REVIEW' || a.status === 'SUBMITTED').length;

  // Moderation Reports count
  const openReports = moderationReports.filter((r) => r.status === 'OPEN' || r.status === 'UNDER_REVIEW').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
              <ShieldCheck className="h-3.5 w-3.5 text-purple-300" /> Platform Super Admin Governance
            </span>
            <span className="text-xs text-purple-200">
              Central Master Controller
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Platform Overview & Telemetry</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Live operations monitor across Creators, Brands, Marketing Agencies, Campaign Moderation, and Real-Time Proposals.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex items-center gap-1.5 rounded-2xl bg-white/10 p-1.5 border border-white/20 self-start md:self-auto">
          {(['7D', '30D', '90D', 'ALL'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setDateFilter(period)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                dateFilter === period
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-purple-200 hover:text-white hover:bg-white/5'
              }`}
            >
              {period === 'ALL' ? 'All Time' : `Last ${period}`}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Pillars Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Creator Pillar */}
        <Link
          href="/admin/creators"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-emerald-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700 transition-colors flex items-center gap-1">
              <Users className="h-4 w-4 text-emerald-600" /> Creators
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              {activeCreators} Active
            </span>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{totalCreators}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
            <span>Suspended: <strong className="text-rose-600">{suspendedCreators}</strong></span>
            <span>Roster: <strong>100% Verified</strong></span>
          </div>
        </Link>

        {/* Publisher Pillar */}
        <Link
          href="/admin/publishers"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-indigo-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-indigo-700 transition-colors flex items-center gap-1">
              <Building2 className="h-4 w-4 text-indigo-600" /> Publishers
            </span>
            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
              {activePublishers} Active
            </span>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{totalPublishers}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
            <span>Verified: <strong className="text-emerald-600">100%</strong></span>
            <span>Campaigns: <strong>{campaigns.length}</strong></span>
          </div>
        </Link>

        {/* Campaign Pillar */}
        <Link
          href="/admin/campaigns"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-amber-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-amber-700 transition-colors flex items-center gap-1">
              <Megaphone className="h-4 w-4 text-amber-600" /> Campaigns
            </span>
            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              {pendingReviewCampaigns} Pending
            </span>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{totalCampaigns}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
            <span>Live: <strong className="text-emerald-600">{activeCampaigns}</strong></span>
            <span>Paused: <strong className="text-slate-600">{pausedCampaigns}</strong></span>
          </div>
        </Link>

        {/* Applications Pillar */}
        <Link
          href="/admin/applications"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-purple-200 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-purple-700 transition-colors flex items-center gap-1">
              <FileCheck className="h-4 w-4 text-purple-600" /> Proposals
            </span>
            <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
              {acceptedApps} Deals Closed
            </span>
          </div>
          <div className="text-3xl font-extrabold text-purple-700 mt-2">{totalApplications}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
            <span>Shortlisted: <strong>{shortlistedApps}</strong></span>
            <span>Reviewing: <strong>{underReviewApps}</strong></span>
          </div>
        </Link>
      </div>

      {/* Campaign Moderation Queue & Platform Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Campaign Moderation Queue */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-purple-700" /> Campaign Moderation Queue
              </h2>
              <p className="text-xs text-slate-500">Live compliance review for publisher promotional briefs</p>
            </div>
            <Link
              href="/admin/campaigns"
              className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1"
            >
              View All Campaigns <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-3 font-semibold">Campaign Title</th>
                  <th className="pb-3 font-semibold">Publisher</th>
                  <th className="pb-3 font-semibold">Compensation</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Admin Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.slice(0, 4).map((camp) => (
                  <tr key={camp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 max-w-[200px]">
                      <div className="font-bold text-slate-900 truncate">{camp.title}</div>
                      <span className="text-[10px] text-slate-400">
                        {camp.platform} &bull; {camp.category}
                      </span>
                    </td>
                    <td className="py-3 text-slate-700 font-medium">{camp.brand_name}</td>
                    <td className="py-3 font-bold text-emerald-600">
                      ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          camp.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : camp.status === 'PAUSED'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {camp.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {camp.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => {
                            rejectCampaign(camp.id, 'Moderator safety check required');
                            toast.warning(`Campaign "${camp.title}" suspended.`);
                          }}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition-colors"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            approveCampaign(camp.id);
                            toast.success(`Campaign "${camp.title}" approved & live.`);
                          }}
                          className="rounded-lg bg-purple-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-purple-600 transition-colors"
                        >
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Platform Alerts & Recent Audit Trail */}
        <div className="space-y-6">
          {/* Moderation Open Reports Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase">
                <AlertTriangle className="h-4 w-4 text-rose-500" /> Moderation Reports
              </span>
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                {openReports} Open
              </span>
            </div>

            {moderationReports.slice(0, 2).map((rep) => (
              <div key={rep.id} className="rounded-xl bg-slate-50 p-3 text-xs border border-slate-100 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{rep.reason}</span>
                  <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                    {rep.status}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] line-clamp-2">{rep.details}</p>
                <div className="text-[10px] text-slate-400 pt-1">Target: {rep.entity_title}</div>
              </div>
            ))}

            <Link
              href="/admin/moderation"
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Go to Moderation Queue <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {/* Recent Audit Trail Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase">
                <Clock className="h-4 w-4 text-purple-600" /> Recent Audit Events
              </span>
              <Link href="/admin/audit-logs" className="text-[11px] font-bold text-purple-700 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-2 text-xs">
              {auditLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="border-b border-slate-100 pb-2 last:border-none">
                  <div className="font-bold text-slate-800 text-[11px]">{log.action}</div>
                  <div className="text-slate-500 text-[10px]">{log.reason}</div>
                  <div suppressHydrationWarning className="text-slate-400 text-[9px]">
                    {new Date(log.timestamp).toLocaleTimeString()} &bull; Actor: {log.actor_name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
