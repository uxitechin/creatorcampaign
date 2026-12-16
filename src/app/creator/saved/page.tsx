'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { Bookmark, ArrowRight, MapPin, Users, Trash2, Compass } from 'lucide-react';
import { toast } from 'sonner';

export default function SavedCampaignsPage() {
  const { campaigns, savedCampaigns, toggleSaveCampaign } = useApp();

  const bookmarkedCampaigns = campaigns.filter((c) => savedCampaigns.includes(c.id));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Saved Opportunities</span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Saved Brand Campaigns</h1>
        <p className="mt-1 text-xs text-slate-500">
          Campaigns you bookmarked to review or apply for later.
        </p>
      </div>

      {bookmarkedCampaigns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">You haven&apos;t saved any campaigns yet</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            Browse through active brand collaborations and click the bookmark icon on any card to save it here.
          </p>
          <Link
            href="/creator/explore"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
          >
            <Compass className="h-4 w-4" /> Explore Campaigns
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookmarkedCampaigns.map((camp) => (
            <div
              key={camp.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {camp.platform}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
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
                      onClick={() => {
                        toggleSaveCampaign(camp.id);
                        toast.info('Removed from saved campaigns');
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Remove from saved"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors line-clamp-2">
                  {camp.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">By {camp.brand_name}</p>

                <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">{camp.description}</p>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Users className="h-3 w-3" /> Min Followers:
                    </span>
                    <span className="font-bold text-slate-800">{camp.min_followers.toLocaleString()}+</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Compensation:</span>
                    <span className="font-bold text-emerald-600">
                      ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100">
                <Link
                  href={`/campaigns/${camp.id}`}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  View & Apply <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
