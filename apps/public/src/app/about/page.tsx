import React from 'react';
import { GradientExploreButton } from '@promo/shared-ui';
import { ShieldCheck, Users, Zap } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="clay-card p-7 sm:p-12">
        <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-xs font-extrabold text-[#C93B1B]">
          About CREATORS CAMPAIGN
        </span>
        <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1F1A17]">
          Businesses Create. Creators Apply. Without Login Barriers
        </h1>
        <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#5E524A]">
          CREATORS CAMPAIGN replaces messy group chats and scattered spreadsheets with a dedicated three-portal marketplace. Creators discover verified promotional campaigns publicly and submit their interest directly without creating or maintaining an account.
        </p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="clay-card-sm p-6">
            <Zap className="h-6 w-6 text-[#FF6B4A]" />
            <h2 className="mt-3 text-base font-extrabold text-[#1F1A17]">Frictionless Discovery</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#665951]">
              Every campaign displays clear budgets, fixed or negotiable terms, deadlines, and open slots upfront.
            </p>
          </div>
          <div className="clay-card-sm p-6">
            <ShieldCheck className="h-6 w-6 text-[#0F9D6E]" />
            <h2 className="mt-3 text-base font-extrabold text-[#1F1A17]">Privacy First</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#665951]">
              Influencer contact numbers, email addresses, and quoted charges are strictly private to the campaign owner and platform admins.
            </p>
          </div>
          <div className="clay-card-sm p-6">
            <Users className="h-6 w-6 text-[#D95B26]" />
            <h2 className="mt-3 text-base font-extrabold text-[#1F1A17]">Curated Quality</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#665951]">
              Platform administrators review campaigns before publishing so creators only see legitimate opportunities.
            </p>
          </div>
        </div>

        <div className="mt-8">
          <GradientExploreButton href="/explore" size="md" className="w-full sm:w-auto">
            Discover Opportunities
          </GradientExploreButton>
        </div>
      </div>
    </div>
  );
}
