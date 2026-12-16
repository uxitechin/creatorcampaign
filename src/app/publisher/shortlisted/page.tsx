'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MessageCircle,
  Phone,
  Eye,
  Filter,
  ArrowRight,
  TrendingUp,
  Download,
  Search,
  FileSpreadsheet,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { CampaignApplication, ApplicationStatus } from '@/types';

export default function ShortlistedCreatorsPage() {
  const {
    publisherProfile,
    campaigns,
    applications,
    allCreators,
    updateApplicationStatus,
    exportApplicantsCSV,
  } = useApp();

  const [campaignFilter, setCampaignFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<CampaignApplication | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Publisher's campaigns
  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);

  // Shortlisted applications for publisher's campaigns
  const shortlistedApps = applications.filter((app) => {
    const isMine = myCampaigns.some((c) => c.id === app.campaign_id);
    return isMine && app.status === 'SHORTLISTED';
  });

  const filtered = shortlistedApps.filter((app) => {
    if (campaignFilter !== 'ALL' && app.campaign_id !== campaignFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = app.snapshot_profile.full_name.toLowerCase().includes(q);
      const matchHandle = app.snapshot_profile.handle.toLowerCase().includes(q);
      const camp = myCampaigns.find((c) => c.id === app.campaign_id);
      const matchCamp = camp?.title.toLowerCase().includes(q);
      if (!matchName && !matchHandle && !matchCamp) return false;
    }
    return true;
  });

  const handleStatusChange = (appId: string, newStatus: ApplicationStatus) => {
    updateApplicationStatus(appId, newStatus);
    toast.success(
      newStatus === 'ACCEPTED'
        ? 'Creator deal confirmed and moved to Selected Collaborations!'
        : `Application status updated to ${newStatus.replace('_', ' ')}.`
    );
    if (selectedApp && selectedApp.id === appId) {
      setSelectedApp(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
              <BookmarkCheck className="h-3.5 w-3.5 text-indigo-300" /> Vetted Talent Roster
            </span>
            <span className="text-xs text-indigo-300">
              {shortlistedApps.length} Shortlisted Candidates
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Shortlisted Creators</h1>
          <p className="mt-1 text-xs text-indigo-200 max-w-2xl leading-relaxed">
            Review vetted applicants, inspect dual-follower verified snapshots, unlock direct coordination details, and finalize partnership deals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => exportApplicantsCSV()}
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <Download className="h-4 w-4" /> Export Shortlist CSV
          </button>
          <Link
            href="/publisher/selected"
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-500 transition-colors"
          >
            <CheckCircle2 className="h-4 w-4" /> View Selected Deals
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search creator name, handle, or campaign..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <label className="text-xs font-semibold text-slate-600 shrink-0 flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" /> Campaign:
          </label>
          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="w-full md:w-72 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-indigo-600 focus:outline-none"
          >
            <option value="ALL">All Active Campaigns ({shortlistedApps.length})</option>
            {myCampaigns.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Shortlisted Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <BookmarkCheck className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Shortlisted Creators Found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            {shortlistedApps.length === 0
              ? 'You have not shortlisted any creators yet. Review applicants from your campaigns and click "Shortlist" to add them here.'
              : 'No shortlisted candidates match your search filters.'}
          </p>
          <Link
            href="/publisher/applications"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 transition-colors"
          >
            Review Campaign Applicants <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((app) => {
            const camp = myCampaigns.find((c) => c.id === app.campaign_id);
            const liveCreator = allCreators.find((c) => c.id === app.creator_id);
            const liveFollowers =
              liveCreator?.social_accounts?.[0]?.current_followers ||
              liveCreator?.social_accounts?.[0]?.current_subscribers ||
              app.snapshot_followers;
            const followerDiff = liveFollowers - app.snapshot_followers;

            // Coordination WhatsApp link with prefilled message
            const cleanPhone = (app.snapshot_profile.city ? '919876543210' : '919811122233');
            const waText = encodeURIComponent(
              `Hello ${app.snapshot_profile.full_name}, this is ${publisherProfile.organization_name}. Your application for "${camp?.title}" was shortlisted! We would like to finalize deliverables and schedule.`
            );
            const waUrl = `https://wa.me/${cleanPhone}?text=${waText}`;

            return (
              <div
                key={app.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
              >
                {/* Top Banner Accent */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600" />

                <div>
                  {/* Creator Header */}
                  <div className="flex items-start justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl border border-slate-200 overflow-hidden bg-slate-100 shrink-0">
                        {app.snapshot_profile.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={app.snapshot_profile.avatar_url}
                            alt={app.snapshot_profile.full_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-bold text-indigo-600 text-sm">
                            {app.snapshot_profile.full_name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-slate-900 text-sm truncate">
                            {app.snapshot_profile.full_name}
                          </h3>
                          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                        </div>
                        <a
                          href={app.snapshot_profile.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-semibold truncate"
                        >
                          {app.snapshot_profile.handle} <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-700 shrink-0">
                      Shortlisted
                    </span>
                  </div>

                  {/* Campaign Target */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Campaign</span>
                    <span className="block text-xs font-semibold text-slate-800 truncate mt-0.5">
                      {camp?.title || 'Brand Campaign'}
                    </span>
                  </div>

                  {/* Dual-Follower Inspector (Req #8 of Master Spec) */}
                  <div className="mt-4 grid grid-cols-2 gap-2 border-y border-slate-100 py-3 text-xs">
                    <div className="rounded-lg bg-slate-50/70 p-2">
                      <span className="block text-[10px] text-slate-400 font-semibold">
                        Snapshot at Apply
                      </span>
                      <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                        {app.snapshot_followers.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500">Reach: {app.snapshot_reach.toLocaleString()}</span>
                    </div>

                    <div className="rounded-lg bg-emerald-50/50 p-2 border border-emerald-100/50">
                      <span className="block text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" /> Live Followers
                      </span>
                      <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                        {liveFollowers.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-emerald-600 font-medium">
                        {followerDiff >= 0 ? `+${followerDiff.toLocaleString()} growth` : 'Verified'}
                      </span>
                    </div>
                  </div>

                  {/* Quoted Rate vs Budget */}
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Quoted Fee:</span>
                    <span className="font-extrabold text-indigo-600 text-sm">
                      ₹{(app.creator_quote_price || app.snapshot_expected_price || 0).toLocaleString()}
                    </span>
                  </div>

                  {/* Pitch snippet */}
                  {app.creator_pitch && (
                    <p className="mt-3 text-xs text-slate-600 line-clamp-2 bg-slate-50/50 rounded-lg p-2 italic border border-slate-100">
                      &ldquo;{app.creator_pitch}&rdquo;
                    </p>
                  )}

                  {/* Publisher Private Notes */}
                  {app.publisher_notes && (
                    <div className="mt-2 text-[11px] text-amber-800 bg-amber-50 rounded-lg p-2 border border-amber-200">
                      <span className="font-bold">Internal Note:</span> {app.publisher_notes}
                    </div>
                  )}
                </div>

                {/* Unlocked Actions */}
                <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {/* One-Click WhatsApp Connect */}
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 px-3 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-2xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>

                    {/* Snapshot Inspector */}
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 text-slate-500" /> Dossier
                    </button>
                  </div>

                  {/* Final Deal Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(app.id, 'ACCEPTED')}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-indigo-600 transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Accept Deal
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(app.id, 'REJECTED')}
                      className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 transition-colors"
                      title="Decline applicant"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Snapshot Dossier Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white font-bold text-base flex items-center justify-center">
                  {selectedApp.snapshot_profile.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{selectedApp.snapshot_profile.full_name}</h3>
                  <p className="text-xs text-slate-500 font-semibold">{selectedApp.snapshot_profile.handle}</p>
                </div>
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
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-400 block text-[10px] font-semibold">Snapshot Followers</span>
                <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                  {selectedApp.snapshot_followers.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-400 block text-[10px] font-semibold">Quoted Fee</span>
                <span className="font-extrabold text-emerald-600 text-sm mt-0.5 block">
                  ₹{(selectedApp.creator_quote_price || selectedApp.snapshot_expected_price || 0).toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-400 block text-[10px] font-semibold">Location</span>
                <span className="font-semibold text-slate-800 text-xs mt-0.5 block truncate">
                  {selectedApp.snapshot_profile.city || 'Pan India'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-800">Creator Application Pitch:</span>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600 leading-relaxed border border-slate-100">
                {selectedApp.creator_pitch || 'No pitch text provided.'}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-800">Categories & Languages:</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedApp.snapshot_profile.categories.map((c) => (
                  <span key={c} className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 text-[11px]">
                    {c}
                  </span>
                ))}
                {selectedApp.snapshot_profile.languages.map((l) => (
                  <span key={l} className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 text-[11px]">
                    {l}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleStatusChange(selectedApp.id, 'ACCEPTED')}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/25"
              >
                Confirm & Accept Deal
              </button>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
