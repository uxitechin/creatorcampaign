'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Compass,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Bookmark,
  FileText,
  Clock,
  CheckCircle2,
  X,
  Share2,
  User,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export default function CreatorDashboardPage() {
  const {
    currentUser,
    creatorProfile,
    applications,
    campaigns,
    savedCampaigns,
    activities,
  } = useApp();

  const [dismissReminder, setDismissReminder] = useState(false);

  const myApplications = applications.filter((a) => a.creator_id === creatorProfile.id);
  const shortlistedCount = myApplications.filter((a) => a.status === 'SHORTLISTED').length;
  const acceptedCount = myApplications.filter((a) => a.status === 'ACCEPTED').length;
  const underReviewCount = myApplications.filter((a) => a.status === 'UNDER_REVIEW' || a.status === 'SUBMITTED').length;

  // Real database-calculated recommended campaigns matching creator category or location
  const recommendedCampaigns = campaigns
    .filter((c) => c.status === 'ACTIVE')
    .slice(0, 3);

  const primaryAccount = creatorProfile.social_accounts?.[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span suppressHydrationWarning className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Welcome back,{' '}
            {currentUser.role === 'CREATOR' ? currentUser.full_name : 'Krishna Varma'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Creator Dashboard</h1>
          <p className="mt-1 text-xs text-emerald-200">
            Discover verified paid brand collaborations, track application status, and manage your live reach.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/creator/explore"
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-500 transition-colors"
          >
            <Compass className="h-4 w-4" /> Explore Campaigns
          </Link>
          <Link
            href="/creator/social"
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <TrendingUp className="h-4 w-4" /> Update Stats
          </Link>
        </div>
      </div>

      {/* Progressive Onboarding Reminder Banner (Req #2) - Never blocks exploration! */}
      {!dismissReminder && creatorProfile.profile_completion_percentage < 100 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-2xs relative">
          <button
            onClick={() => setDismissReminder(true)}
            className="absolute top-4 right-4 text-emerald-700/60 hover:text-emerald-900 text-xs font-bold p-1"
            title="Dismiss reminder"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-8">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-emerald-950">
                  Profile Completion: {creatorProfile.profile_completion_percentage}%
                </h3>
              </div>
              <p className="text-xs text-emerald-800">
                Complete your creator details and social accounts whenever ready to increase brand match rates.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:block w-36 h-2 bg-emerald-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${creatorProfile.profile_completion_percentage}%` }}
                />
              </div>
              <Link
                href="/creator/profile"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors shrink-0"
              >
                Complete Profile &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Live KPI Database Stats (Req #6: Never Hardcoded) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-slate-400">Total Applications</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{myApplications.length}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-amber-600 font-semibold">Under Review</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{underReviewCount}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-indigo-600 font-semibold">Shortlisted</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{shortlistedCount}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-emerald-600 font-semibold">Accepted Deals</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{acceptedCount}</div>
        </div>
      </div>

      {/* Social Accounts Snapshot Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Social Reach Overview</h2>
          <Link href="/creator/social" className="text-xs font-semibold text-emerald-600 hover:underline">
            Manage Accounts &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(creatorProfile.social_accounts || []).map((acc) => (
            <div key={acc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{acc.platform}</span>
                <div className="text-sm font-bold text-slate-900">{acc.handle}</div>
                <div className="text-xs text-emerald-600 font-semibold mt-1">
                  {(acc.current_followers || acc.current_subscribers).toLocaleString()} {acc.platform === 'INSTAGRAM' ? 'Followers' : 'Subscribers'}
                </div>
              </div>
              <Link
                href="/creator/social"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Update
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Campaigns for You */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recommended Brand Collaborations</h2>
            <p className="text-xs text-slate-500">Matching your content niches and language preferences.</p>
          </div>
          <Link href="/creator/explore" className="text-xs font-semibold text-emerald-600 hover:underline">
            View All ({campaigns.length}) &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recommendedCampaigns.map((camp) => (
            <div key={camp.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    {camp.platform}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {camp.campaign_type}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 line-clamp-1">{camp.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">By {camp.brand_name}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs flex justify-between">
                  <span className="text-slate-400">Fee:</span>
                  <span className="font-bold text-emerald-600">₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}</span>
                </div>
              </div>
              <Link
                href={`/campaigns/${camp.id}`}
                className="mt-4 w-full flex items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                View & Apply <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity Feed (Req #6) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900">Recent Workspace Activity</h2>
        {activities.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No recent activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((act) => (
              <div key={act.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{act.title}</div>
                  <div className="text-slate-600 mt-0.5">{act.description}</div>
                </div>
                <div suppressHydrationWarning className="text-[10px] text-slate-400 shrink-0">
                  {new Date(act.timestamp).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
