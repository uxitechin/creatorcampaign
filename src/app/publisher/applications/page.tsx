'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Users,
  Download,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Phone,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { CampaignApplication, ApplicationStatus } from '@/types';

function ApplicationsContent() {
  const searchParams = useSearchParams();
  const initialCampFilter = searchParams.get('campaignId') || 'ALL';

  const {
    publisherProfile,
    campaigns,
    applications,
    creatorProfile,
    updateApplicationStatus,
    exportApplicantsCSV,
  } = useApp();

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(initialCampFilter);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedApp, setSelectedApp] = useState<CampaignApplication | null>(null);

  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);
  const publisherApplications = applications.filter((app) =>
    myCampaigns.some((c) => c.id === app.campaign_id)
  );

  const filtered = publisherApplications.filter((app) => {
    if (selectedCampaignId !== 'ALL' && app.campaign_id !== selectedCampaignId) return false;
    if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
    return true;
  });

  const handleStatusChange = (appId: string, status: ApplicationStatus) => {
    updateApplicationStatus(appId, status);
    toast.success(`Application updated to ${status.replace('_', ' ')}.`);
    if (selectedApp && selectedApp.id === appId) {
      setSelectedApp({ ...selectedApp, status });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Applicant Tracking</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Creator Applications</h1>
          <p className="mt-1 text-xs text-slate-500">
            Review incoming creator pitches, compare snapshot followers with live counts, and shortlist talent.
          </p>
        </div>

        <button
          onClick={() => exportApplicantsCSV(selectedCampaignId === 'ALL' ? undefined : selectedCampaignId)}
          className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors w-fit"
        >
          <Download className="h-4 w-4 text-indigo-600" /> Export CSV Roster
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Campaign</label>
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-medium"
            >
              <option value="ALL">All My Campaigns ({myCampaigns.length})</option>
              {myCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="ACCEPTED">Selected / Accepted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-900">{filtered.length}</span> applicants
        </div>
      </div>

      {/* Applications Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No applicants match your filter</h3>
          <p className="mt-1 text-xs text-slate-500">
            Publish campaigns and share opportunities to start receiving applications.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                  <th className="py-3.5 px-4 font-semibold">Applicant & Handle</th>
                  <th className="py-3.5 px-4 font-semibold">Campaign</th>
                  <th className="py-3.5 px-4 font-semibold">Followers (At Apply Time)</th>
                  <th className="py-3.5 px-4 font-semibold">Quoted Fee</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => {
                  const camp = myCampaigns.find((c) => c.id === app.campaign_id);
                  const isAccepted = app.status === 'ACCEPTED';
                  const isShortlisted = app.status === 'SHORTLISTED';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{app.snapshot_profile.full_name}</div>
                        <div className="text-[11px] text-indigo-600 font-medium">
                          {app.snapshot_profile.handle} &bull; {app.snapshot_profile.city || 'India'}
                        </div>
                        {/* WhatsApp Coordination unlock once shortlisted/selected */}
                        {(isShortlisted || isAccepted) && (
                          <div className="mt-1">
                            <a
                              href={`https://wa.me/919876543210?text=Hi%20${encodeURIComponent(
                                app.snapshot_profile.full_name
                              )},%20Spark%20Media%20has%20shortlisted%20you%20for%20our%20campaign`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              WhatsApp Talent
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[180px]">
                        <span className="font-semibold text-slate-800 line-clamp-1">{camp?.title}</span>
                        <span className="text-[10px] text-slate-400">{camp?.platform}</span>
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
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            app.status === 'SHORTLISTED'
                              ? 'bg-indigo-50 text-indigo-700'
                              : app.status === 'ACCEPTED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : app.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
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
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> Inspect
                          </button>

                          {app.status !== 'SHORTLISTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'SHORTLISTED')}
                              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Shortlist
                            </button>
                          )}

                          {app.status !== 'ACCEPTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'ACCEPTED')}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Accept
                            </button>
                          )}

                          {app.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'REJECTED')}
                              className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Reject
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

      {/* Creator Profile & Snapshot Modal (Req §8) */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Applicant Profile & Audit Snapshot</h3>
                <span className="text-xs text-slate-500">Dual-Follower Verification (Req §8)</span>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* DUAL FOLLOWER COMPARISON (Req §8 Requirement) */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
              <div className="border-r border-slate-200 pr-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  1. Followers At Application Time (Frozen)
                </span>
                <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {selectedApp.snapshot_followers.toLocaleString()}
                </div>
                <span className="text-[10px] text-slate-500">
                  Frozen on {new Date(selectedApp.applied_at).toLocaleDateString()}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  2. Current Reported Followers
                </span>
                <div className="text-2xl font-extrabold text-emerald-600 mt-0.5">
                  {/* Pulls latest from creator account */}
                  {(
                    creatorProfile.social_accounts?.find((a) => a.platform === selectedApp.snapshot_profile.platform)
                      ?.current_followers || selectedApp.snapshot_followers
                  ).toLocaleString()}
                </div>
                <span className="text-[10px] text-emerald-700 font-medium">Live from Creator Profile</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block text-[11px]">Creator Name</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_profile.full_name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Handle / Link</span>
                  <a
                    href={selectedApp.snapshot_profile.profile_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline flex items-center gap-1 font-semibold"
                  >
                    {selectedApp.snapshot_profile.handle} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Location</span>
                  <strong className="text-slate-900">{selectedApp.snapshot_profile.city || 'India'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Quoted Collaboration Price</span>
                  <strong className="text-emerald-600">
                    ₹{(selectedApp.creator_quote_price || selectedApp.snapshot_expected_price || 0).toLocaleString()}
                  </strong>
                </div>
              </div>

              {selectedApp.creator_pitch && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-700 block">Creator Pitch / Cover Note:</span>
                  <p className="text-slate-600 italic mt-0.5">&ldquo;{selectedApp.creator_pitch}&rdquo;</p>
                </div>
              )}
            </div>

            {/* Status Control Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Current Status:</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                  {selectedApp.status}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedApp.id, 'SHORTLISTED')}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedApp.id, 'ACCEPTED')}
                  className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
                >
                  Accept & Select
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedApp.id, 'REJECTED')}
                  className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading applications...</div>}>
      <ApplicationsContent />
    </Suspense>
  );
}
