'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Campaign } from '@promo/shared-types';
import { influencerApplicationSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal, LegoPressButton, formatCurrency } from '@promo/shared-ui';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

type FormValues = z.infer<typeof influencerApplicationSchema>;

export function CampaignApplyForm({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittingLock, setSubmittingLock] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const supabaseConnected = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(influencerApplicationSchema),
    defaultValues: {
      campaignId: campaign.id,
      budgetMode: campaign.budgetMode,
      campaignBudget: campaign.budget,
      fullName: '',
      mobileNumber: '',
      email: '',
      location: '',
      instagramUrl: '',
      instagramFollowers: 0,
      youtubeUrl: '',
      youtubeSubscribers: 0,
      otherSocialLinks: '',
      expectedCharges: campaign.budgetMode === 'FIXED' ? campaign.budget : undefined,
      budgetAccepted: false,
      availability: '',
      preferredTimings: '',
      additionalNotes: '',
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (submittingLock || isSubmitted) {
      return;
    }

    setServerError(null);

    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info('Validation passed. Connect Supabase to submit applications to the owner dashboard.');
      return;
    }

    setSubmittingLock(true);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (res.status === 503 && data.disconnected) {
        setSubmittingLock(false);
        setNoticeOpen(true);
        return;
      }

      if (!res.ok || !data.ok) {
        setSubmittingLock(false);
        setServerError(data.error || 'Could not submit your application.');
        toast.error(data.error || 'Could not submit your application.');
        return;
      }

      setSubmittingLock(false);
      setIsSubmitted(true);
      toast.success('Application submitted to the campaign owner!');
      router.push(`/applications/submitted?campaign=${encodeURIComponent(campaign.title)}`);
    } catch {
      setSubmittingLock(false);
      setServerError('Network error while submitting application. Please try again.');
      toast.error('Network error while submitting application.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href={`/campaigns/${campaign.id}`}
        className="clay-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Campaign Details
      </Link>

      <div className="clay-card p-5 sm:p-10">
        <div className="border-b border-[#E7D9CD] pb-5">
          <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
            Direct Application · No Login Required
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1F1A17]">
            {campaign.title}
          </h1>
          <p className="mt-1 text-xs font-bold text-[#665951]">
            {campaign.businessName} · {campaign.platform} · Budget: {formatCurrency(campaign.budget)} ({campaign.budgetMode})
          </p>
        </div>

        {serverError ? (
          <div role="alert" className="mt-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-8" noValidate>
          {/* 1. Personal Information */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              1. Personal Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fullName" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  {...register('fullName')}
                  placeholder="e.g. Rhea Deshpande"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.fullName ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.fullName.message}</p> : null}
              </div>

              <div>
                <label htmlFor="mobileNumber" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="mobileNumber"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  {...register('mobileNumber')}
                  placeholder="+91 98480 55443"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.mobileNumber ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.mobileNumber.message}</p> : null}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="you@example.com"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.email ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.email.message}</p> : null}
              </div>

              <div>
                <label htmlFor="location" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Location (City) *
                </label>
                <input
                  id="location"
                  type="text"
                  {...register('location')}
                  placeholder="e.g. Hyderabad"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.location ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.location.message}</p> : null}
              </div>
            </div>
          </section>

          {/* 2. Social Media */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              2. Social Media Profiles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="instagramUrl" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Instagram Profile URL
                </label>
                <input
                  id="instagramUrl"
                  type="url"
                  inputMode="url"
                  {...register('instagramUrl')}
                  placeholder="https://instagram.com/yourhandle"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.instagramUrl ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.instagramUrl.message}</p> : null}
              </div>

              <div>
                <label htmlFor="instagramFollowers" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Instagram Followers
                </label>
                <input
                  id="instagramFollowers"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  {...register('instagramFollowers', { valueAsNumber: true })}
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
              </div>

              <div>
                <label htmlFor="youtubeUrl" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  YouTube Channel URL
                </label>
                <input
                  id="youtubeUrl"
                  type="url"
                  inputMode="url"
                  {...register('youtubeUrl')}
                  placeholder="https://youtube.com/@yourchannel"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.youtubeUrl ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.youtubeUrl.message}</p> : null}
              </div>

              <div>
                <label htmlFor="youtubeSubscribers" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  YouTube Subscribers
                </label>
                <input
                  id="youtubeSubscribers"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  {...register('youtubeSubscribers', { valueAsNumber: true })}
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="otherSocialLinks" className="block text-xs font-bold text-[#433A34] mb-1.5">
                Other Social Links (Optional)
              </label>
              <input
                id="otherSocialLinks"
                type="text"
                {...register('otherSocialLinks')}
                placeholder="Portfolio, X/Twitter, or past brand reel URL"
                className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
              />
            </div>
          </section>

          {/* 3. Pricing */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              3. Pricing &amp; Budget Terms
            </h2>
            <div className="clay-card-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#544942]">Campaign Budget ({campaign.budgetMode})</span>
                <span className="text-lg font-extrabold text-[#0A7D53]">
                  {formatCurrency(campaign.budget)}
                </span>
              </div>

              {campaign.budgetMode === 'FIXED' ? (
                <label className="flex items-start gap-3 cursor-pointer text-xs font-bold text-[#1F1A17]">
                  <input
                    type="checkbox"
                    {...register('budgetAccepted')}
                    className="mt-0.5 h-5 w-5 rounded accent-[#FF6B4A]"
                  />
                  <span>
                    I explicitly accept the fixed campaign budget of {formatCurrency(campaign.budget)} for the stated deliverables.
                  </span>
                </label>
              ) : (
                <div>
                  <label htmlFor="expectedCharges" className="block text-xs font-bold text-[#433A34] mb-1.5">
                    Your Expected Charges (₹) *
                  </label>
                  <input
                    id="expectedCharges"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    {...register('expectedCharges', { valueAsNumber: true })}
                    placeholder="Enter your proposed fee in INR"
                    className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                  />
                  {errors.expectedCharges ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.expectedCharges.message}</p>
                  ) : null}
                </div>
              )}

              {errors.budgetAccepted ? (
                <p className="text-[11px] font-bold text-rose-700">{errors.budgetAccepted.message}</p>
              ) : null}
            </div>
          </section>

          {/* 4. Additional Information */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              4. Availability &amp; Notes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="availability" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Availability *
                </label>
                <input
                  id="availability"
                  type="text"
                  {...register('availability')}
                  placeholder="e.g. Weekends & evenings Dec 20–27"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.availability ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.availability.message}</p> : null}
              </div>

              <div>
                <label htmlFor="preferredTimings" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Preferred Timings *
                </label>
                <input
                  id="preferredTimings"
                  type="text"
                  {...register('preferredTimings')}
                  placeholder="e.g. 5:00 PM - 7:30 PM IST"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.preferredTimings ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.preferredTimings.message}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="additionalNotes" className="block text-xs font-bold text-[#433A34] mb-1.5">
                Additional Notes
              </label>
              <textarea
                id="additionalNotes"
                rows={3}
                {...register('additionalNotes')}
                placeholder="Share relevant past collaborations, shoot setup, or questions for the business owner..."
                className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
              />
            </div>
          </section>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E7D9CD] pt-6">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#665951]">
              <ShieldCheck className="h-4 w-4 text-[#0F9D6E] shrink-0" />
              <span>Your application is routed privately to {campaign.businessName} and never shown publicly.</span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {!supabaseConnected ? (
                <Link
                  href={`/applications/submitted?campaign=${encodeURIComponent(campaign.title)}&preview=1`}
                  className="clay-btn-secondary mt-[7px] mb-[8px] inline-flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap px-4 py-3 text-xs font-bold"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F9D6E] shrink-0" /> Preview Submitted Screen
                </Link>
              ) : null}
              <LegoPressButton
                type="submit"
                size="md"
                loading={isSubmitting || submittingLock}
                loadingText="Submitting..."
                completed={isSubmitted}
                completedText="Application Submitted"
                disabled={isSubmitting || submittingLock || isSubmitted}
                className="w-full sm:w-auto"
              >
                Submit Application
              </LegoPressButton>
            </div>
          </div>
        </form>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel="Submit Influencer Application"
        variant="clay"
      />
    </div>
  );
}
