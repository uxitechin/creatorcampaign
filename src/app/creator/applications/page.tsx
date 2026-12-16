'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  AlertCircle,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { CampaignApplication, ApplicationStatus } from '@/types';

export default function MyApplicationsPage() {
  const { applications, campaigns, creatorProfile, withdrawApplication } = useApp();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedApp, setSelectedApp] = useState<CampaignApplication | null>(null);

  const myApplications = applications.filter((a) => a.creator_id === creatorProfile.id);

  const filtered = myApplications.filter((app) => {
    if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
    return true;
  });

  const handleWithdraw = (appId: string) => {
    if (confirm('Are you sure you want to withdraw this application?')) {
      withdrawApplication(appId);
      toast.info('Application withdrawn.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Application Pipeline</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">My Campaign Applications</h1>
          <p className="mt-1 text-xs text-slate-500">
            Track submitted proposals. Each application permanently preserves your snapshot at the moment of applying.
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-semibold"
          >
            <option value="ALL">All Statuses ({myApplications.length})</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="ACCEPTED">Accepted Deals</option>
            <option value="REJECTED">Rejected</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No applications found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Browse through active brand collaborations and apply with 1-click snapshot creation.
          </p>
          <Link
            href="/creator/explore"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
          >
            Explore Campaigns
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                  <th className="py-3.5 px-4 font-semibold">Campaign & Brand</th>
                  <th className="py-3.5 px-4 font-semibold">Applied At</th>
                  <th className="py-3.5 px-4 font-semibold">Snapshot Followers</th>
                  <th className="py-3.5 px-4 font-semibold">Quoted Fee</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => {
                  const camp = campaigns.find((c) => c.id === app.campaign_id);
                  return (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <div className="font-bold text-slate-900 truncate">{camp?.title || 'Campaign'}</div>
                        <div className="text-[11px] text-slate-500">{camp?.brand_name} &bull; {camp?.platform}</div>
                      </td>
                      <td suppressHydrationWarning className="py-3.5 px-4 text-slate-600">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {app.snapshot_followers.toLocaleString()}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          Reach: {app.snapshot_reach.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-600">
                        ₹{(app.creator_quote_price || app.snapshot_expected_price || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            app.status === 'SHORTLISTED'
                              ? 'bg-indigo-50 text-indigo-700'
                              : app.status === 'ACCEPTED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : app.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
                              : app.status === 'WITHDRAWN'
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {app.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" /> Snapshot
                          </button>
                          {app.status === 'SUBMITTED' && (
                            <button
                              onClick={() => handleWithdraw(app.id)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Immutable Snapshot Viewer Modal (Req #9 & #10) */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">Application Frozen Snapshot</h3>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              This is the exact profile and metrics snapshot stored at the time of application. Even if your statistics change later, this snapshot remains untouched for the publisher.
            </p>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-400 block text-[11px]">Creator Name</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_profile.full_name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Handle</span>
                  <strong className="text-emerald-700">{selectedApp.snapshot_profile.handle}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Snapshot Followers</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_followers.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Snapshot Reach</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_reach.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Location</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_profile.city || 'India'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Quoted Price</span>
                  <strong className="text-emerald-600">₹{(selectedApp.creator_quote_price || 0).toLocaleString()}</strong>
                </div>
              </div>

              {selectedApp.creator_pitch && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-400 block text-[11px]">Creator Pitch</span>
                  <p className="mt-0.5 text-slate-800 italic">&ldquo;{selectedApp.creator_pitch}&rdquo;</p>
                </div>
              )}

              {selectedApp.publisher_notes && (
                <div className="pt-2 border-t border-slate-200 bg-emerald-50/50 p-2 rounded-xl">
                  <span className="text-emerald-800 block text-[11px] font-bold">Publisher Note</span>
                  <p className="text-slate-700 mt-0.5">{selectedApp.publisher_notes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close Snapshot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
