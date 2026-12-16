'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Users,
  CheckCircle,
  ArrowRight,
  Filter,
  Bookmark,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';

export default function CampaignExplorePage() {
  const {
    campaigns,
    savedCampaigns,
    toggleSaveCampaign,
    applications,
    applyForCampaign,
    creatorProfile,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [minFollowersFilter, setMinFollowersFilter] = useState<number>(0);

  const categories = ['ALL', 'Lifestyle', 'Food', 'Tech', 'Travel', 'Fashion', 'Education'];

  const filteredCampaigns = campaigns.filter((camp) => {
    if (camp.status !== 'ACTIVE') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = camp.title.toLowerCase().includes(q);
      const matchBrand = camp.brand_name.toLowerCase().includes(q);
      const matchLoc = camp.location.toLowerCase().includes(q);
      if (!matchTitle && !matchBrand && !matchLoc) return false;
    }
    if (selectedPlatform !== 'ALL' && camp.platform !== selectedPlatform) return false;
    if (selectedType !== 'ALL' && camp.campaign_type !== selectedType) return false;
    if (selectedCategory !== 'ALL' && camp.category !== selectedCategory) return false;
    if (minFollowersFilter > 0 && camp.min_followers > minFollowersFilter) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Discover Opportunities</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-1">Explore Brand Campaigns</h1>
          <p className="mt-1 text-xs text-slate-500">
            Browse verified paid, barter, and hybrid promotional collaborations tailored to your follower reach.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          Showing <span className="text-slate-900 font-bold">{filteredCampaigns.length}</span> active campaigns
        </div>
      </div>

      {/* Filter and Search Bar (Req #9) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm mb-8 space-y-4">
        {/* Top search input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by campaign title, brand name, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        {/* Facet Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Platform</label>
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
            >
              <option value="ALL">All Platforms</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="YOUTUBE">YouTube</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Collab Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
            >
              <option value="ALL">All Types</option>
              <option value="PAID">Paid Only</option>
              <option value="HYBRID">Hybrid (Gift + Cash)</option>
              <option value="BARTER">Barter</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Min Followers</label>
            <select
              value={minFollowersFilter}
              onChange={(e) => setMinFollowersFilter(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
            >
              <option value={0}>Any Follower Tier</option>
              <option value={2000}>Up to 2k+ Followers</option>
              <option value={5000}>Up to 5k+ Followers</option>
              <option value={10000}>Up to 10k+ Followers</option>
              <option value={50000}>Up to 50k+ Followers</option>
            </select>
          </div>
        </div>
      </div>

      {/* Campaign Grid */}
      {filteredCampaigns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Filter className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-4 text-base font-bold text-slate-800">No campaigns match your filters</h3>
          <p className="mt-1 text-xs text-slate-500">Try loosening your search terms or selecting all platforms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map((camp) => (
            <div
              key={camp.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-lg transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {camp.platform}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                        camp.campaign_type === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : camp.campaign_type === 'HYBRID'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {camp.campaign_type}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const saved = await toggleSaveCampaign(camp.id);
                          toast.success(saved ? 'Campaign saved to bookmarks!' : 'Removed from saved campaigns');
                        } catch {
                          toast.error('Please sign in as a creator to save campaigns.');
                        }
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-50 transition-colors"
                      title={savedCampaigns.includes(camp.id) ? 'Remove bookmark' : 'Bookmark campaign'}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          savedCampaigns.includes(camp.id) ? 'fill-emerald-600 text-emerald-600' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                  {camp.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">Brand: {camp.brand_name}</p>

                <p className="mt-3 text-xs text-slate-600 line-clamp-3 leading-relaxed">{camp.description}</p>

                {/* Shoot Types Badges */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {camp.shoot_types.map((st) => (
                    <span
                      key={st}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                    >
                      {st.replace('_', ' ')}
                    </span>
                  ))}
                </div>

                {/* Requirements Summary */}
                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> Min Followers:
                    </span>
                    <span className="font-bold text-slate-800">{camp.min_followers.toLocaleString()}+</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> Location:
                    </span>
                    <span className="font-semibold text-slate-800 truncate max-w-[150px]">{camp.location}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Compensation:</span>
                    <span className="font-bold text-emerald-600">
                      ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {(() => {
                const hasApplied = applications.some((a) => a.campaign_id === camp.id && a.creator_id === creatorProfile.id);
                return (
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2">
                    {hasApplied ? (
                      <div className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 py-2.5 text-xs font-bold text-emerald-700">
                        <CheckCircle className="h-4 w-4" /> Application Submitted
                      </div>
                    ) : (
                      <button
                        onClick={async () => {
                          const res = await applyForCampaign(
                            camp.id,
                            '1-Click quick application submitted from Explore feed.',
                            camp.budget_min || 3500
                          );
                          if (res.success) {
                            toast.success(`Applied to "${camp.title}" successfully!`);
                          } else {
                            toast.error(res.message);
                          }
                        }}
                        type="button"
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 transition-all shadow-xs active:scale-[0.98]"
                      >
                        <Zap className="h-3.5 w-3.5" /> 1-Click Apply
                      </button>
                    )}
                    <Link
                      href={`/campaigns/${camp.id}`}
                      className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      title="View Full Campaign Requirements"
                    >
                      Details <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Link>
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
