import React from 'react';
import Link from 'next/link';
import { BrandMark, UxitechAttribution } from '@promo/shared-ui';
import { ShieldCheck } from 'lucide-react';

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-white/80 bg-[#EFE4DA]/85">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark size="lg" variant="full" className="h-14 w-14 sm:h-16 sm:w-16" />
              <span className="text-base font-extrabold text-[#1F1A17]">CREATORS CAMPAIGN</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#665951]">
              Businesses Create. Creators Apply. Browse verified campaigns and submit applications directly without registration friction.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <div className="font-extrabold uppercase tracking-wider text-[#847267]">Marketplace</div>
              <ul className="space-y-2 font-semibold text-[#473D37]">
                <li><Link href="/" className="hover:text-[#D94524]">Home</Link></li>
                <li><Link href="/explore" className="hover:text-[#D94524]">Explore Campaigns</Link></li>
                <li><Link href="/about" className="hover:text-[#D94524]">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-[#D94524]">Contact</Link></li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="font-extrabold uppercase tracking-wider text-[#847267]">Privacy</div>
              <div className="flex items-start gap-2 rounded-2xl bg-white/65 p-3 text-[11px] leading-relaxed text-[#544942]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F9D6E]" />
                <span>Applicant phone numbers, emails, and quotes stay private to the campaign owner.</span>
              </div>
            </div>
          </div>

          <div className="clay-card-sm p-5">
            <div className="text-xs font-extrabold text-[#1F1A17]">Zero Account Required</div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#665951]">
              Browse verified brand briefs, inspect fixed or negotiable budgets, and submit your interest directly.
            </p>
            <Link
              href="/explore"
              className="clay-btn-primary mt-4 inline-flex items-center px-4 py-2.5 text-xs font-bold"
            >
              Browse Campaigns
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-[#E1D2C5] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[11px] font-medium text-[#75665D]">
          <span>© 2026 CREATORS CAMPAIGN · Businesses Create. Creators Apply.</span>
          <UxitechAttribution tone="cream" />
        </div>
      </div>
    </footer>
  );
}
