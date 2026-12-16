'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  CheckCircle2,
  Phone,
  Mail,
  ExternalLink,
  MessageCircle,
  Download,
  Filter,
  Search,
  Calendar,
  CheckSquare,
  Square,
  Clock,
  ArrowRight,
  ShieldCheck,
  Megaphone,
} from 'lucide-react';
import { toast } from 'sonner';

export default function SelectedCreatorsPage() {
  const {
    publisherProfile,
    campaigns,
    applications,
    allCreators,
    allUsers,
    exportApplicantsCSV,
  } = useApp();

  const [campaignFilter, setCampaignFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Milestone tracking state per application (persisted in session)
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, string[]>>({
    'app-2': ['brief_sent', 'script_approved'],
    'app-4': ['brief_sent', 'script_approved', 'store_visit_scheduled'],
  });

  const toggleMilestone = (appId: string, milestoneKey: string) => {
    setCompletedMilestones((prev) => {
      const current = prev[appId] || [];
      const updated = current.includes(milestoneKey)
        ? current.filter((m) => m !== milestoneKey)
        : [...current, milestoneKey];
      return { ...prev, [appId]: updated };
    });
    toast.success('Deliverable milestone progress updated!');
  };

  // Publisher's campaigns
  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);

  // Accepted applications for publisher's campaigns
  const acceptedApps = applications.filter((app) => {
    const isMine = myCampaigns.some((c) => c.id === app.campaign_id);
    return isMine && app.status === 'ACCEPTED';
  });

  const filtered = acceptedApps.filter((app) => {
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

  // Calculate total committed budget
  const totalCommittedSpend = acceptedApps.reduce(
    (sum, a) => sum + (a.creator_quote_price || a.snapshot_expected_price || 0),
    0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Active Partnerships
            </span>
            <span className="text-xs text-emerald-200">
              {acceptedApps.length} Confirmed Creators
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Selected Creators & Deals</h1>
          <p className="mt-1 text-xs text-emerald-200 max-w-2xl leading-relaxed">
            Manage active creator partnerships, track production deliverables, access direct contact credentials, and disburse campaign payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2 text-right">
            <span className="text-[10px] text-emerald-200 block uppercase font-semibold">Committed Spend</span>
            <span className="text-lg font-extrabold text-white">₹{totalCommittedSpend.toLocaleString()}</span>
          </div>
          <button
            onClick={() => exportApplicantsCSV()}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-500 transition-colors"
          >
            <Download className="h-4 w-4" /> Export Production Roster
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search selected creator name, handle, or campaign..."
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
            <option value="ALL">All Campaigns ({acceptedApps.length})</option>
            {myCampaigns.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Roster Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Selected Creators Yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            When you accept applicants from your campaign applicant pool or shortlisted candidates, they will appear here with production milestones and full contact credentials.
          </p>
          <Link
            href="/publisher/shortlisted"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
          >
            Go to Shortlisted Creators <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((app) => {
            const camp = myCampaigns.find((c) => c.id === app.campaign_id);
            const creatorUser = allUsers.find(
              (u) =>
                u.full_name === app.snapshot_profile.full_name ||
                u.id === allCreators.find((c) => c.id === app.creator_id)?.user_id
            );
            const appMilestones = completedMilestones[app.id] || [];

            const creatorPhone = creatorUser?.phone || '+91 98765 43210';
            const creatorEmail = creatorUser?.email || 'creator.collab@gmail.com';
            const cleanPhone = creatorPhone.replace(/\D/g, '');

            const waText = encodeURIComponent(
              `Hi ${app.snapshot_profile.full_name}, this is ${publisherProfile.organization_name}. Reaching out regarding your confirmed collaboration on "${camp?.title}". Let us discuss draft review!`
            );
            const waUrl = `https://wa.me/${cleanPhone}?text=${waText}`;

            const milestonesList = [
              { key: 'brief_sent', label: '1. Campaign Brief & Script Shared' },
              { key: 'script_approved', label: '2. Storyboard / Outline Approved' },
              { key: 'draft_received', label: '3. Video Draft Submitted for Review' },
              { key: 'content_live', label: '4. Content Published Live & Verified' },
              { key: 'payment_done', label: '5. Creator Payment Disbursed' },
            ];

            const completedCount = milestonesList.filter((m) => appMilestones.includes(m.key)).length;
            const progressPct = Math.round((completedCount / milestonesList.length) * 100);

            return (
              <div
                key={app.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Creator Info & Campaign */}
                  <div className="flex items-start gap-4">
                    <div className="h-14 w-14 rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 shrink-0">
                      {app.snapshot_profile.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={app.snapshot_profile.avatar_url}
                          alt={app.snapshot_profile.full_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-bold text-emerald-700 text-lg">
                          {app.snapshot_profile.full_name.charAt(0)}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-slate-900 text-base">
                          {app.snapshot_profile.full_name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" /> Confirmed Partner
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-0.5">
                        <a
                          href={app.snapshot_profile.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                        >
                          {app.snapshot_profile.handle} <ExternalLink className="h-3 w-3" />
                        </a>
                        <span className="text-xs text-slate-300">&bull;</span>
                        <span className="text-xs text-slate-500">{app.snapshot_profile.city || 'Hyderabad'}</span>
                        <span className="text-xs text-slate-300">&bull;</span>
                        <span className="text-xs font-semibold text-slate-700">
                          {app.snapshot_followers.toLocaleString()} Followers
                        </span>
                      </div>

                      <div className="mt-3 rounded-xl bg-slate-50 p-2.5 border border-slate-100 inline-block max-w-md">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Campaign</span>
                        <span className="text-xs font-bold text-slate-800 truncate block">
                          {camp?.title || 'Brand Campaign'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Financial & Direct Contact Details */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 shrink-0">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200/60 p-3 text-left lg:text-right">
                      <span className="text-[10px] uppercase font-bold text-emerald-700 block">Agreed Honorarium</span>
                      <span className="text-xl font-extrabold text-emerald-700 block">
                        ₹{(app.creator_quote_price || app.snapshot_expected_price || 0).toLocaleString()}
                      </span>
                      <span className="text-[10px] text-emerald-600 font-medium">Standard Payment Terms (Net 7)</span>
                    </div>

                    {/* Contact Channels */}
                    <div className="flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors shadow-2xs"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                      <a
                        href={`tel:${creatorPhone}`}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-slate-500" /> {creatorPhone}
                      </a>
                      <a
                        href={`mailto:${creatorEmail}`}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                        title={creatorEmail}
                      >
                        <Mail className="h-3.5 w-3.5 text-slate-500" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Production Deliverables Checklist */}
                <div className="mt-6 pt-5 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Production Deliverables Tracker
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {completedCount} / {milestonesList.length} Done ({progressPct}%)
                      </span>
                    </div>

                    <div className="w-36 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {milestonesList.map((m) => {
                      const isDone = appMilestones.includes(m.key);
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => toggleMilestone(app.id, m.key)}
                          className={`flex items-center gap-2 rounded-xl p-2.5 text-xs text-left transition-all border ${
                            isDone
                              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900 font-semibold shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {isDone ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400 shrink-0" />
                          )}
                          <span className="text-[11px] leading-tight">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
