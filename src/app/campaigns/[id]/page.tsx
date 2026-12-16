'use client';

import React, { useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Calendar,
  MapPin,
  Users,
  Film,
  Video,
  Award,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Send,
  ArrowLeft,
  Sparkles,
  Lock,
  Bookmark,
  HelpCircle,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

function CampaignDetailContent() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params?.id as string;

  const { campaigns, creatorProfile, currentUser, applications, applyForCampaign, savedCampaigns, toggleSaveCampaign } = useApp();
  const [pitch, setPitch] = useState('');
  const [quotePrice, setQuotePrice] = useState<number>(3500);
  const [showApplyModal, setShowApplyModal] = useState(false);

  const campaign = campaigns.find((c) => c.id === campaignId);

  if (!campaign) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">Campaign not found</h2>
        <Link href="/creator/explore" className="mt-4 inline-block text-xs font-semibold text-emerald-600">
          &larr; Back to Explore
        </Link>
      </div>
    );
  }

  // Check 3-state creator eligibility (Req #8): 1. Eligible, 2. Not Eligible, 3. Missing Information
  const primaryAccount =
    creatorProfile.social_accounts?.find((a) => a.platform === campaign.platform) ||
    creatorProfile.social_accounts?.[0];

  const hasAccount = !!primaryAccount;
  const currentFollowers = primaryAccount ? (primaryAccount.current_followers || primaryAccount.current_subscribers || 0) : 0;
  
  let eligibilityState: 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'MISSING_INFO' = 'ELIGIBLE';
  if (!hasAccount) {
    eligibilityState = 'MISSING_INFO';
  } else if (currentFollowers < campaign.min_followers) {
    eligibilityState = 'NOT_ELIGIBLE';
  }

  const hasApplied = applications.some((a) => a.campaign_id === campaign.id && a.creator_id === creatorProfile.id);
  const isSaved = savedCampaigns.includes(campaign.id);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyForCampaign(campaign.id, pitch, quotePrice);
    if (res.success) {
      toast.success(res.message);
      setShowApplyModal(false);
      router.push('/creator/applications');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/creator/explore"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to all campaigns
      </Link>

      {/* Main Campaign Card */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Banner Header */}
        <div className="relative bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-300">
                {campaign.platform} Campaign
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  campaign.campaign_type === 'PAID'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {campaign.campaign_type}
              </span>
            </div>

            <span className="text-xs text-indigo-200">
              Deadline: {new Date(campaign.application_deadline).toLocaleDateString()}
            </span>
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">{campaign.title}</h1>
          <p className="mt-1 text-xs text-indigo-200 font-medium">Published by {campaign.brand_name}</p>

          {/* Quick Stat Pill Highlights */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/10 pt-6 text-xs">
            <div>
              <span className="text-indigo-300 block">Min Followers</span>
              <span className="text-base font-bold text-white">{campaign.min_followers.toLocaleString()}+</span>
            </div>
            <div>
              <span className="text-indigo-300 block">Compensation</span>
              <span className="text-base font-bold text-emerald-400">
                ₹{campaign.budget_min.toLocaleString()} &ndash; ₹{campaign.budget_max.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-indigo-300 block">Location</span>
              <span className="text-base font-bold text-white truncate block">{campaign.location}</span>
            </div>
            <div>
              <span className="text-indigo-300 block">Languages</span>
              <span className="text-base font-bold text-white">{campaign.languages.join(', ')}</span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-8 space-y-8">
          {/* Section A: Description */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-indigo-600 mb-2">
              Campaign Overview & Brief
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {campaign.description}
            </p>
          </div>

          {/* Section D & E: Deliverables & Production Requirements */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Required Deliverables</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="rounded-xl bg-white p-3 border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block">Reels</span>
                <span className="text-lg font-bold text-slate-900">{campaign.reels_count}</span>
              </div>
              <div className="rounded-xl bg-white p-3 border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block">Stories</span>
                <span className="text-lg font-bold text-slate-900">{campaign.stories_count}</span>
              </div>
              <div className="rounded-xl bg-white p-3 border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block">Feed Posts</span>
                <span className="text-lg font-bold text-slate-900">{campaign.posts_count}</span>
              </div>
              <div className="rounded-xl bg-white p-3 border border-slate-200 shadow-2xs">
                <span className="text-slate-400 block">Video Duration</span>
                <span className="text-lg font-bold text-slate-900">{campaign.video_duration_seconds || 30}s</span>
              </div>
            </div>

            <div className="pt-2 text-xs text-slate-600">
              <strong className="text-slate-800">Shoot Style:</strong>{' '}
              {campaign.shoot_types.map((st) => st.replace('_', ' ')).join(', ')}
            </div>
            {campaign.custom_shoot_requirements && (
              <div className="text-xs text-slate-600">
                <strong className="text-slate-800">Custom Notes:</strong> {campaign.custom_shoot_requirements}
              </div>
            )}
          </div>

          {/* Eligibility Verification Card (Req #8: 3-State Logic) */}
          <div className="rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
                Your Eligibility Status
              </h4>
              <div className="text-xs text-slate-600 space-y-1">
                {eligibilityState === 'ELIGIBLE' && (
                  <>
                    <p>
                      Your reported {primaryAccount?.platform} count:{' '}
                      <strong className="text-slate-900">{currentFollowers.toLocaleString()} followers</strong>
                    </p>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" /> You meet the mandatory minimum requirement ({campaign.min_followers.toLocaleString()}+ followers)
                    </span>
                  </>
                )}

                {eligibilityState === 'NOT_ELIGIBLE' && (
                  <>
                    <p>
                      Your reported count: <strong className="text-slate-900">{currentFollowers.toLocaleString()}</strong> &bull; Required:{' '}
                      <strong className="text-slate-900">{campaign.min_followers.toLocaleString()}</strong>
                    </p>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                      <AlertCircle className="h-4 w-4" /> Below required follower count ({campaign.min_followers.toLocaleString()})
                    </span>
                  </>
                )}

                {eligibilityState === 'MISSING_INFO' && (
                  <>
                    <p className="text-slate-500">
                      This campaign requires an active <strong className="text-slate-800">{campaign.platform}</strong> account.
                    </p>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                      <HelpCircle className="h-4 w-4" /> Missing {campaign.platform} Account &mdash;{' '}
                      <Link href="/creator/social" className="underline font-bold text-amber-700">
                        Add Account in Social Settings
                      </Link>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const saved = await toggleSaveCampaign(campaign.id);
                    toast.success(saved ? 'Saved to bookmarks!' : 'Removed from bookmarks');
                  } catch {
                    toast.error('Please sign in as a creator to save campaigns.');
                  }
                }}
                className={`flex items-center gap-1.5 rounded-xl border px-4 py-3 text-xs font-semibold transition-colors ${
                  isSaved
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-emerald-600 text-emerald-600' : ''}`} />
                {isSaved ? 'Saved' : 'Save'}
              </button>

              {hasApplied ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-xs font-bold text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" /> Application Submitted
                </div>
              ) : (
                <button
                  onClick={() => setShowApplyModal(true)}
                  disabled={eligibilityState === 'NOT_ELIGIBLE'}
                  className={`rounded-xl px-6 py-3 text-xs font-bold text-white shadow-md transition-colors ${
                    eligibilityState === 'NOT_ELIGIBLE'
                      ? 'bg-slate-300 cursor-not-allowed text-slate-500'
                      : 'bg-emerald-600 shadow-emerald-600/30 hover:bg-emerald-700'
                  }`}
                >
                  Apply for Campaign &rarr;
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 1-Click Application Modal with Snapshot Preview */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Confirm Campaign Application</h3>
                <p className="text-xs text-slate-500">{campaign.title}</p>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Profile Snapshot Notice */}
            <div className="my-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 p-4 text-xs text-indigo-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-indigo-950">
                <Sparkles className="h-4 w-4 text-indigo-600" /> Auto-Attached Immutable Profile Snapshot:
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 pt-1">
                <div>
                  <strong>Creator:</strong> {currentUser.full_name}
                </div>
                <div>
                  <strong>Handle:</strong> {primaryAccount?.handle}
                </div>
                <div>
                  <strong>Followers:</strong> {currentFollowers.toLocaleString()}
                </div>
                <div>
                  <strong>Location:</strong> {currentUser.city || 'Vijayawada'}
                </div>
              </div>
              <p className="text-[10px] text-indigo-700 italic border-t border-indigo-200/50 pt-2">
                This snapshot will be frozen into this application. Even if you update your follower count tomorrow, the brand sees your stats at the exact moment of applying.
              </p>
            </div>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expected Pricing Quote for this Campaign (₹)
                </label>
                <input
                  type="number"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Creator Pitch / Relevant Experience (Optional)
                </label>
                <textarea
                  rows={3}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  placeholder="Share past reel links, language fluency, or ideas you have for this campaign..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-md hover:bg-indigo-700"
                >
                  Confirm & Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CampaignDetailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Loading campaign details...</div>}>
      <CampaignDetailContent />
    </Suspense>
  );
}
