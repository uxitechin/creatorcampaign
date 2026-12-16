'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  Megaphone,
  CheckCircle2,
  Users,
  Briefcase,
} from 'lucide-react';

export default function HomePage() {
  const { campaigns, switchRole } = useApp();
  const activeCampaigns = campaigns.filter((c) => c.status === 'ACTIVE').slice(0, 3);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 py-1.5 shadow-sm mb-8">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-semibold text-slate-800">
              Centralized Creator Promotions & Collaboration Platform
            </span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Stop losing brand deals in <span className="text-indigo-600">WhatsApp groups</span> & messy spreadsheets.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 leading-relaxed">
            One organized home for regional & national creator campaigns. Creators discover verified opportunities, maintain live follower stats, and apply in 1-click. Brands and agencies manage applications seamlessly.
          </p>

          {/* Quick Persona Entrypoints */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/creator/dashboard"
              onClick={() => switchRole('CREATOR')}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition-all hover:scale-[1.02]"
            >
              <Zap className="h-4 w-4" /> I am a Creator &mdash; Join Free
            </Link>
            <Link
              href="/publisher/dashboard"
              onClick={() => switchRole('PUBLISHER')}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 transition-all"
            >
              <Megaphone className="h-4 w-4 text-indigo-600" /> I am a Brand / Agency &mdash; Post Campaign
            </Link>
          </div>

          {/* Feature Highlights Pill Bar */}
          <div className="mt-14 pt-8 border-t border-slate-100 flex flex-wrap items-center justify-center gap-8 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Immutable Profile Snapshots
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Audited Follower Timelines
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Zero Form Fatigue
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> WhatsApp Coordination Ready
            </span>
          </div>
        </div>
      </section>

      {/* Live Featured Campaigns Section */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Active Opportunities</span>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
                Featured Brand Collaborations
              </h2>
            </div>
            <Link
              href="/creator/explore"
              className="mt-4 md:mt-0 flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All Campaigns <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {camp.platform}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                        camp.campaign_type === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : camp.campaign_type === 'HYBRID'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {camp.campaign_type}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900 line-clamp-2">{camp.title}</h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">By {camp.brand_name}</p>

                  <p className="mt-3 text-xs text-slate-600 line-clamp-3 leading-relaxed">{camp.description}</p>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Min Followers:</span>
                      <span className="font-semibold text-slate-800">{camp.min_followers.toLocaleString()}+</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Location:</span>
                      <span className="font-semibold text-slate-800">{camp.location}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Compensation:</span>
                      <span className="font-bold text-emerald-600">
                        ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <Link
                    href={`/campaigns/${camp.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                  >
                    View Details & Apply <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Solves the Ecosystem Problem */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Why the Old WhatsApp & Google Form Method is Broken
            </h2>
            <p className="mt-4 text-slate-600 text-sm leading-relaxed">
              Managing promotional collaborations through personal DMs, disorganized chat rooms, and endless spreadsheets creates confusion, misses deadlines, and wastes creator and agency time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 text-left">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 mb-6">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">For Content Creators</h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>One single professional profile. No more re-entering links & stats every day.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Transparent tracking: know when you are under review, shortlisted, or accepted.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Maintain auditable follower growth timelines.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 text-left">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 mb-6">
                <Briefcase className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">For Brands & Agencies</h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Comprehensive campaign builder covering Sections A through H.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Filter and shortlist applicants in 1 click; export clean rosters.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Immutable snapshots guarantee reported follower counts at application time.</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 text-left">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 mb-6">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">For Middlemen & Coordinators</h3>
              <ul className="mt-4 space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Publish requirements on behalf of clients effortlessly.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Maintain an organized creator database with instant reach verification.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>Transition shortlisted creators directly into WhatsApp coordination groups.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
