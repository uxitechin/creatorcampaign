import React from 'react';
import Link from 'next/link';
import { GradientExploreButton } from '@promo/shared-ui';
import { ArrowLeft, Compass } from 'lucide-react';

export default function PublicNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="clay-card p-8 sm:p-12 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
          <Compass className="h-7 w-7" />
        </div>

        <div>
          <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-xs font-extrabold text-[#C93B1B]">
            404 · Public Influencer Marketplace (Port 4000)
          </span>
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1A17]">
            Page not found on the Public Marketplace
          </h1>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#665951]">
            Looking for Business Owner tools or Admin approvals? Those run on separate portals: Owner Portal is on port <strong>4001</strong> and Super Admin Portal (e.g. <code>/approvals</code>) is on port <strong>4002</strong>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <GradientExploreButton href="/explore" size="md" className="w-full sm:w-auto">
            Explore Campaigns
          </GradientExploreButton>
          <Link
            href="/"
            className="clay-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
