import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Compass, Home, Info } from 'lucide-react';

export default async function ApplicationSubmittedPage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string; preview?: string }>;
}) {
  const { campaign, preview } = await searchParams;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="clay-card p-8 sm:p-12 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E5F9F1] text-[#0A7D53] shadow-[6px_6px_14px_rgba(16,185,129,0.2),-4px_-4px_10px_rgba(255,255,255,0.9)]">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#221C19]">
          {preview === '1' ? 'Application Confirmation (UI Preview)' : 'Application Submitted!'}
        </h1>

        <p className="text-sm leading-relaxed text-[#5E524A]">
          {campaign ? (
            <>
              Confirmation layout for <strong>{campaign}</strong>. The business owner will review your social reach, availability, and pricing privately.
            </>
          ) : (
            'Your interest has been packaged for private review by the business owner.'
          )}
        </p>

        {preview === '1' ? (
          <div className="clay-inset p-4 text-left text-xs text-[#6E6159] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#FF6B4A] shrink-0 mt-0.5" />
            <span>
              UI Preview Notice: No database record was created because Supabase credentials are not connected yet.
            </span>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/explore" className="clay-btn-primary inline-flex items-center gap-2 px-6 py-3 text-xs font-bold">
            <Compass className="h-4 w-4" /> Explore More Campaigns
          </Link>
          <Link href="/" className="clay-btn-secondary inline-flex items-center gap-2 px-6 py-3 text-xs font-bold">
            <Home className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
