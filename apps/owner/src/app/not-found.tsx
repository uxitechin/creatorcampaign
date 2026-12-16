import React from 'react';
import Link from 'next/link';
import { OwnerActionButton } from '@promo/shared-ui';
import { ArrowLeft, Briefcase } from 'lucide-react';

export default function OwnerNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <div className="clay-panel p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
          <Briefcase className="h-7 w-7" />
        </div>

        <div>
          <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-xs font-extrabold text-[#C93B1B]">
            404 · Business Owner Portal (Port 4001)
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1F1A17]">
            Page not found in Owner Portal
          </h1>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#665951]">
            Return to your Business Owner dashboard, or switch to port <strong>4000</strong> for Public Marketplace and port <strong>4002</strong> for Super Admin.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <OwnerActionButton href="/dashboard" size="md" className="w-full sm:w-auto">
            Go to Owner Dashboard
          </OwnerActionButton>
          <Link
            href="/campaigns"
            className="clay-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" /> My Campaigns
          </Link>
        </div>
      </div>
    </div>
  );
}
