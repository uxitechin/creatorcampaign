'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Sparkles,
  ShieldCheck,
  MapPin,
  Camera,
  Video,
  CheckCircle2,
  ExternalLink,
  Lock,
  ArrowLeft,
  DollarSign,
} from 'lucide-react';

export default function CreatorPreviewPage() {
  const { currentUser, creatorProfile } = useApp();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Banner Warning & Link back */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <Link
          href="/creator/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Profile Editor
        </Link>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Live Brand & Agency Preview
        </span>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Cover Header */}
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="h-24 w-24 overflow-hidden rounded-2xl border-2 border-emerald-400 bg-white/10 shrink-0 shadow-lg">
              {currentUser.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentUser.avatar_url} alt={currentUser.full_name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-3xl font-bold">
                  {currentUser.full_name.charAt(0)}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">{currentUser.full_name}</h1>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  Verified Creator
                </span>
              </div>
              <p className="mt-1 text-xs text-emerald-200">
                {currentUser.display_name} &bull; {currentUser.city || 'India'}
              </p>
            </div>
          </div>
        </div>

        {/* Profile Content */}
        <div className="p-8 space-y-8">
          {/* Bio */}
          {currentUser.bio && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Creator Bio</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{currentUser.bio}</p>
            </div>
          )}

          {/* Social Reach Reported */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Verified Social Accounts & Metrics
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(creatorProfile.social_accounts || []).map((acc) => (
                <div key={acc.id} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs">
                      {acc.platform === 'INSTAGRAM' ? <Camera className="h-5 w-5 text-pink-600" /> : <Video className="h-5 w-5 text-rose-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{acc.handle}</div>
                      <div className="text-[11px] text-emerald-600 font-semibold">
                        {(acc.current_followers || acc.current_subscribers).toLocaleString()} Followers
                      </div>
                    </div>
                  </div>
                  <a
                    href={acc.profile_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 text-slate-400 hover:text-emerald-600"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Categories & Languages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Content Niches</h3>
              <div className="flex flex-wrap gap-1.5">
                {(creatorProfile.categories || []).map((cat) => (
                  <span key={cat} className="rounded-lg bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    {cat}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Spoken Languages</h3>
              <div className="flex flex-wrap gap-1.5">
                {(creatorProfile.languages || []).map((lang) => (
                  <span key={lang} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing & Privacy Protection Notice (Req #13) */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Indicative Pricing Range</span>
                <div className="text-lg font-extrabold text-slate-900">
                  ₹{creatorProfile.expected_price_min.toLocaleString()} &ndash; ₹{creatorProfile.expected_price_max.toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Lock className="h-4 w-4 text-emerald-600" /> Contact Details Protected
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Per platform privacy policy, your phone number and private coordinates are hidden until an agency shortlists or accepts your application.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
