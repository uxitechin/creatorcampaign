'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  FileCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  TrendingUp,
  Download,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  BookmarkCheck,
} from 'lucide-react';
import { CampaignApplication, ApplicationStatus } from '@/types';

export default function AdminApplicationsPage() {
  const { applications, campaigns, allCreators, exportApplicantsCSV } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [campaignFilter, setCampaignFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<CampaignApplication | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const filtered = applications.filter((app) => {
    if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
    if (campaignFilter !== 'ALL' && app.campaign_id !== campaignFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = app.snapshot_profile.full_name.toLowerCase().includes(q);
      const matchHandle = app.snapshot_profile.handle.toLowerCase().includes(q);
      const camp = campaigns.find((c) => c.id === app.campaign_id);
      const matchCamp = camp?.title.toLowerCase().includes(q);
      if (!matchName && !matchHandle && !matchCamp) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <FileCheck className="h-3.5 w-3.5 text-purple-300" /> Platform-Wide Proposal Ledger
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Application Pipeline Telemetry</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Monitor real-time creator applications, verify frozen snapshot timestamps against reported follower reach, and track status transitions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportApplicantsCSV()}
          className="flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-xs font-bold text-white shadow-md shadow-purple-700/30 hover:bg-purple-600 transition-colors shrink-0"
        >
          <Download className="h-4 w-4" /> Export All Applications (CSV)
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by creator name, handle, or campaign title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Campaigns</option>
            {campaigns.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Statuses ({applications.length})</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="ACCEPTED">Accepted Deals</option>
            <option value="REJECTED">Rejected</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </div>

      {/* Applications Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Applicant & Handle</th>
                <th className="py-3.5 px-4 font-semibold">Campaign & Publisher</th>
                <th className="py-3.5 px-4 font-semibold">Snapshot Followers</th>
                <th className="py-3.5 px-4 font-semibold">Quoted Fee</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Audit Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((app) => {
                const camp = campaigns.find((c) => c.id === app.campaign_id);

                return (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{app.snapshot_profile.full_name}</div>
                      <div className="text-[11px] text-purple-700 font-semibold">{app.snapshot_profile.handle}</div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="font-bold text-slate-900 truncate">{camp?.title || 'Campaign'}</div>
                      <div className="text-[11px] text-slate-500">
                        {camp?.brand_name} &bull; {camp?.platform}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">
                        {(app.snapshot_followers || app.snapshot_subscribers || 0).toLocaleString()}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        Reach: {app.snapshot_reach.toLocaleString()}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-emerald-600">
                      ₹{(app.creator_quote_price || app.snapshot_expected_price || 0).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          app.status === 'ACCEPTED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : app.status === 'SHORTLISTED'
                            ? 'bg-indigo-50 text-indigo-700'
                            : app.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700'
                            : app.status === 'WITHDRAWN'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {app.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-500 inline mr-1" /> Dossier
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Snapshot Dossier Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full uppercase">
                  Application ID: {selectedApp.id}
                </span>
                <h3 className="font-extrabold text-slate-900 text-base mt-1">
                  {selectedApp.snapshot_profile.full_name} ({selectedApp.snapshot_profile.handle})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Frozen Followers / Subs</span>
                <span className="font-extrabold text-slate-900 text-sm mt-0.5 block">
                  {(selectedApp.snapshot_followers || selectedApp.snapshot_subscribers || 0).toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Quoted Fee</span>
                <span className="font-extrabold text-emerald-600 text-sm mt-0.5 block">
                  ₹{(selectedApp.creator_quote_price || selectedApp.snapshot_expected_price || 0).toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Applied At</span>
                <span suppressHydrationWarning className="font-semibold text-slate-800 text-xs mt-0.5 block">
                  {new Date(selectedApp.applied_at).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-900 uppercase tracking-wider">Creator Pitch</span>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600 leading-relaxed border border-slate-100">
                {selectedApp.creator_pitch || 'No proposal message submitted.'}
              </p>
            </div>

            {selectedApp.publisher_notes && (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 border border-amber-200 space-y-1">
                <span className="font-bold block">Publisher Internal Note:</span>
                <p>{selectedApp.publisher_notes}</p>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
