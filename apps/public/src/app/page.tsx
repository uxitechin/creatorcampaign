import React from 'react';
import Link from 'next/link';
import { fetchPublicMarketplaceData } from '@/lib/public-queries';
import { PromoTicker } from '@/components/PromoTicker';
import { TypewriterHero } from '@/components/TypewriterHero';
import { CampaignCard } from '@/components/CampaignCard';
import { PublicRealtimeBridge } from '@/components/PublicRealtimeBridge';
import { GradientExploreButton } from '@promo/shared-ui';
import { ArrowRight, Layers, Send, ShieldCheck, Search, CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PublicHomePage() {
  const { connected, campaigns: publishedCampaigns, categories } = await fetchPublicMarketplaceData();

  return (
    <div>
      <PublicRealtimeBridge enabled={connected} />
      <TypewriterHero />
      <PromoTicker />

      {/* Promotion Categories */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              Browse by Niche
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A17]">
              Promotion Categories
            </h2>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D94524] hover:underline"
          >
            Explore All Categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/explore?category=${encodeURIComponent(cat.name)}`}
              className="clay-card-sm p-5 sm:p-6 transition-transform hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-[#544942]">
                    {cat.campaignCount} Live Briefs
                  </span>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-[#1F1A17]">{cat.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#665951]">{cat.description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#D94524]">
                Filter Campaigns <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Opportunities */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              Active Collaborations
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A17]">
              Featured Brand Campaigns
            </h2>
          </div>
          <GradientExploreButton href="/explore" size="sm" className="w-full sm:w-auto">
            Explore Now
          </GradientExploreButton>
        </div>

        {publishedCampaigns.length === 0 ? (
          <div className="clay-card p-8 sm:p-10 text-center space-y-2">
            <h3 className="text-lg font-extrabold text-[#1F1A17]">
              New Brand Briefs Publishing Soon
            </h3>
            <p className="text-xs sm:text-sm text-[#665951]">
              Business owners submit campaigns for review daily. Check back shortly or explore niches above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedCampaigns.slice(0, 3).map((camp) => (
              <CampaignCard key={camp.id} campaign={camp} />
            ))}
          </div>
        )}
      </section>

      {/* Dedicated How Direct Apply Works Section */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="clay-card p-6 sm:p-10">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0A7D53]">
              How Direct Apply Works
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#1F1A17]">
              From Discovery to Brand Review Without Creating an Account
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#5E524A]">
              Here is exactly what happens when you apply to a campaign on CREATORS CAMPAIGN:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="clay-card-sm p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-[#1F1A17]">1. Pick a Verified Brief</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#665951]">
                Filter published campaigns by location, social platform, budget, and niche. Review deadlines, open slots, and fixed or negotiable payout terms upfront.
              </p>
            </div>

            <div className="clay-card-sm p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1E3] text-[#D95B26]">
                <Send className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-[#1F1A17]">2. Submit Your Details</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#665951]">
                Click Interested and enter your contact info, Instagram/YouTube stats, availability, and budget acceptance or proposed fee. Zero registration needed.
              </p>
            </div>

            <div className="clay-card-sm p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F9F1] text-[#0A7D53]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-extrabold text-[#1F1A17]">3. Routed Privately to Owner</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#665951]">
                Your submission is linked securely to that campaign&apos;s business owner dashboard for Accept/Reject review. Other influencers can never see your application.
              </p>
            </div>
          </div>

          <div className="mt-6 clay-inset p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#1F1A17]">
              <CheckCircle2 className="h-4 w-4 text-[#0F9D6E] shrink-0" />
              <span>Ready to explore live promotions and creator collaborations?</span>
            </div>
            <GradientExploreButton href="/explore" size="md" className="w-full sm:w-auto shrink-0">
              Discover Opportunities
            </GradientExploreButton>
          </div>
        </div>
      </section>
    </div>
  );
}
