'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { InfluencerHeroIllustration } from './InfluencerHeroIllustration';

const HEADLINES = [
  'Discover Amazing Opportunities',
  'Connect With Growing Brands',
  'Find Your Next Promotion',
];

export function TypewriterHero() {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(HEADLINES[0].length);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return;
    }

    const currentPhrase = HEADLINES[phraseIndex];
    let delay = isDeleting ? 32 : 54;

    if (!isDeleting && charCount === currentPhrase.length) {
      delay = 1800;
    } else if (isDeleting && charCount === 0) {
      delay = 300;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charCount < currentPhrase.length) {
        setCharCount((c) => c + 1);
      } else if (!isDeleting && charCount === currentPhrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setIsDeleting(false);
        setPhraseIndex((idx) => (idx + 1) % HEADLINES.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, isDeleting, phraseIndex]);

  const visibleText = HEADLINES[phraseIndex].slice(0, charCount);

  return (
    <section className="relative overflow-hidden pt-5 pb-6 sm:pt-8 sm:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="clay-card p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Primary Messaging */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FFE6D9] px-3.5 py-1.5 text-xs font-extrabold text-[#C93B1B]">
                <span className="h-2 w-2 rounded-full bg-[#FF6B4A]" aria-hidden="true" />
                Direct Brand Collaborations · No Account Required
              </div>

              <h1 className="min-h-[2.6em] sm:min-h-[2.3em] text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1F1A17] leading-[1.12]">
                <span>{visibleText.slice(0, -1)}</span>
                <span className="whitespace-nowrap">
                  {visibleText.slice(-1)}
                  <span
                    aria-hidden="true"
                    className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-1 rounded-full bg-[#FF6B4A] animate-pulse"
                  />
                </span>
              </h1>

              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#5E524A]">
                CREATORS CAMPAIGN — Businesses Create. Creators Apply. Compare transparent budgets, check open slots, and submit applications directly in under two minutes.
              </p>

              {/* Action Buttons — stacked full width on mobile */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <Link
                  href="/explore"
                  className="cs-action-btn cs-btn-explore-glow w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base"
                >
                  Explore Campaigns
                </Link>
                <a
                  href="#how-it-works"
                  className="clay-btn-secondary w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B4A]"
                >
                  How Direct Apply Works
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-bold text-[#52463F]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F9D6E]" /> No Influencer Signup
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F9D6E]" /> Fixed &amp; Negotiable Pay
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F9D6E]" /> Private Submissions
                </span>
              </div>
            </div>

            {/* Right Hand-Drawn Sketch Artwork */}
            <div className="lg:col-span-6">
              <InfluencerHeroIllustration />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
