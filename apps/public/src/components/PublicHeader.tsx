'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@promo/shared-ui';
import { Compass, Menu, X, ArrowUpRight } from 'lucide-react';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/explore', label: 'Explore Campaigns' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/80 bg-[#FBF6F1]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 sm:h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <BrandMark size="md" variant="compact" />
          <div className="min-w-0">
            <span className="block text-base font-extrabold tracking-tight text-[#1F1A17] truncate">
              CREATORS CAMPAIGN
            </span>
            <span className="hidden sm:block text-[11px] font-semibold text-[#75665D]">
              Businesses Create. Creators Apply.
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-2xl px-4 py-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B4A] ${
                  active
                    ? 'clay-card-sm text-[#D94524] border border-[#FFD6C4]'
                    : 'text-[#544942] hover:bg-white/75 hover:text-[#1F1A17]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/explore"
            className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B4A]"
          >
            <Compass className="h-4 w-4" /> Browse Campaigns <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="clay-btn-secondary flex h-10 w-10 items-center justify-center md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B4A]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-white/80 bg-[#FAF2EA] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-2xl px-4 py-3 text-sm font-bold transition-colors ${
                    active ? 'clay-card-sm text-[#D94524]' : 'text-[#433A34] hover:bg-white/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/explore"
              onClick={() => setMobileOpen(false)}
              className="clay-btn-primary mt-2 flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-bold"
            >
              <Compass className="h-4 w-4" /> Browse Campaigns
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
