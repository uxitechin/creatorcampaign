'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';
import type { Campaign, CampaignCategory } from '@promo/shared-types';
import { BrandMark, GradientExploreButton } from '@promo/shared-ui';
import { CampaignCard } from '@/components/CampaignCard';
import { Search, RotateCcw } from 'lucide-react';

interface ExploreCampaignsClientProps {
  initialCampaigns: Campaign[];
  initialCategories: CampaignCategory[];
  connected: boolean;
}

export function ExploreCampaignsClient({
  initialCampaigns,
  initialCategories,
  connected,
}: ExploreCampaignsClientProps) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'ALL';

  const [liveData, setLiveData] = useState<{
    campaigns: Campaign[];
    categories: CampaignCategory[];
  } | null>(null);
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [minBudget, setMinBudget] = useState<number>(0);

  const campaigns = liveData?.campaigns ?? initialCampaigns;
  const categories = liveData?.categories ?? initialCategories;

  const refreshLive = useCallback(async () => {
    try {
      const res = await fetch('/api/campaigns', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setLiveData({
          campaigns: data.campaigns ?? [],
          categories: data.categories ?? [],
        });
      }
    } catch {
      // Keep current rendered list on transient network glitch.
    }
  }, []);

  useEffect(() => {
    if (!connected) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel('public-explore-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, () => {
        void refreshLive();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_categories' }, () => {
        void refreshLive();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [connected, refreshLive]);

  const publishedCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === 'PUBLISHED'),
    [campaigns]
  );

  const uniqueLocations = useMemo(
    () => ['ALL', ...Array.from(new Set(publishedCampaigns.map((c) => c.location)))],
    [publishedCampaigns]
  );

  const filtered = useMemo(() => {
    return publishedCampaigns.filter((camp) => {
      if (query.trim()) {
        const q = query.toLowerCase();
        const match =
          camp.title.toLowerCase().includes(q) ||
          camp.businessName.toLowerCase().includes(q) ||
          camp.location.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (locationFilter !== 'ALL' && camp.location !== locationFilter) return false;
      if (platformFilter !== 'ALL' && camp.platform !== platformFilter) return false;
      if (categoryFilter !== 'ALL' && camp.category !== categoryFilter) return false;
      if (minBudget > 0 && camp.budget < minBudget) return false;
      return true;
    });
  }, [publishedCampaigns, query, locationFilter, platformFilter, categoryFilter, minBudget]);

  const resetFilters = () => {
    setQuery('');
    setLocationFilter('ALL');
    setPlatformFilter('ALL');
    setCategoryFilter('ALL');
    setMinBudget(0);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#D94A27]">
            Live Marketplace
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#221C19]">
            Explore Campaigns
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#6E6159]">
            Browse published collaborations and apply directly—zero registration required.
          </p>
        </div>
        <div className="clay-card-sm px-4 py-2 text-xs font-extrabold text-[#221C19] w-fit">
          Showing {filtered.length} open campaign{filtered.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Filters Panel */}
      <div className="clay-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#8C7B70]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search campaign title, business name, or city..."
              className="clay-inset w-full pl-11 pr-4 py-3 text-xs font-medium text-[#221C19] placeholder:text-[#8C7B70] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="clay-btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-bold shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div>
            <label className="block text-[11px] font-extrabold text-[#5E524A] mb-1">Location</label>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="clay-inset w-full px-3.5 py-2.5 text-xs font-bold text-[#221C19] focus:outline-none"
            >
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'ALL' ? 'All Locations' : loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#5E524A] mb-1">Platform</label>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="clay-inset w-full px-3.5 py-2.5 text-xs font-bold text-[#221C19] focus:outline-none"
            >
              <option value="ALL">All Platforms</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="YOUTUBE">YouTube</option>
              <option value="BOTH">Instagram &amp; YouTube</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#5E524A] mb-1">Minimum Budget</label>
            <select
              value={minBudget}
              onChange={(e) => setMinBudget(Number(e.target.value))}
              className="clay-inset w-full px-3.5 py-2.5 text-xs font-bold text-[#221C19] focus:outline-none"
            >
              <option value={0}>Any Budget</option>
              <option value={5000}>₹5,000+</option>
              <option value={10000}>₹10,000+</option>
              <option value={15000}>₹15,000+</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#5E524A] mb-1">Promotion Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="clay-inset w-full px-3.5 py-2.5 text-xs font-bold text-[#221C19] focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="clay-card p-10 sm:p-12 text-center space-y-4">
          <div className="flex justify-center">
            <BrandMark size="lg" variant="full" />
          </div>
          <h3 className="text-lg font-extrabold text-[#221C19]">
            {publishedCampaigns.length === 0
              ? 'No active campaigns published yet'
              : 'No campaigns match these filters'}
          </h3>
          <p className="text-xs text-[#6E6159]">
            {publishedCampaigns.length === 0
              ? 'New brand campaigns approved by CREATORS CAMPAIGN appear here in real time.'
              : 'Try clearing your search term or viewing all open brand campaigns.'}
          </p>
          {publishedCampaigns.length > 0 ? (
            <div className="pt-2 flex justify-center">
              <GradientExploreButton
                type="button"
                size="md"
                onClick={resetFilters}
                className="w-full sm:w-auto"
              >
                View All Campaigns
              </GradientExploreButton>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((camp) => (
              <CampaignCard key={camp.id} campaign={camp} />
            ))}
          </div>

          <div className="clay-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-[#1F1A17]">
                Want to browse every open brief without active filters?
              </h2>
              <p className="mt-1 text-xs text-[#665951]">
                Reset filters anytime to inspect all published promotions across India.
              </p>
            </div>
            <GradientExploreButton
              type="button"
              size="md"
              onClick={() => {
                resetFilters();
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="w-full sm:w-auto shrink-0"
            >
              View All Campaigns
            </GradientExploreButton>
          </div>
        </div>
      )}
    </div>
  );
}
