'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Campaign, CampaignRequirement } from '@promo/shared-types';
import {
  influencerApplicationSchema,
  validateDynamicRequirementAnswers,
} from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import {
  DisconnectedNoticeModal,
  LegoPressButton,
  formatBudgetModeLabel,
  formatBudgetSummary,
  formatCurrency,
  formatPromotionLabel,
} from '@promo/shared-ui';
import { ArrowLeft, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

type FormInput = z.input<typeof influencerApplicationSchema>;
type FormOutput = z.output<typeof influencerApplicationSchema>;

export function CampaignApplyForm({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittingLock, setSubmittingLock] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [customAnswers, setCustomAnswers] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    for (const req of campaign.requirements ?? []) {
      init[req.id] = req.inputType === 'MULTI_SELECT' ? [] : '';
    }
    return init;
  });
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});
  const supabaseConnected = isSupabaseConfigured();

  const requirements = useMemo(
    () =>
      [...(campaign.requirements ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    [campaign.requirements]
  );

  const showInstagramFollowers =
    campaign.platform === 'INSTAGRAM' ||
    campaign.platform === 'BOTH' ||
    campaign.platform === 'OTHER';
  const showYouTubeSection =
    campaign.platform === 'YOUTUBE' || campaign.platform === 'BOTH';
  const isProfileBased = campaign.budgetMode === 'PROFILE_BASED';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(influencerApplicationSchema),
    defaultValues: {
      campaignId: campaign.id,
      platform: campaign.platform,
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
      customAnswers: {},
    },
  });

  const setRequirementValue = (req: CampaignRequirement, val: unknown) => {
    setCustomAnswers((prev) => ({ ...prev, [req.id]: val }));
    setCustomErrors((prev) => {
      if (!prev[req.id]) return prev;
      const copy = { ...prev };
      delete copy[req.id];
      return copy;
    });
  };

  const toggleMultiOption = (req: CampaignRequirement, option: string) => {
    const current = Array.isArray(customAnswers[req.id])
      ? (customAnswers[req.id] as string[])
      : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setRequirementValue(req, next);
  };

  const onSubmit = async (values: FormOutput) => {
    if (submittingLock || isSubmitted) return;

    setServerError(null);

    const dynamicValidation = validateDynamicRequirementAnswers(
      requirements.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        inputType: r.inputType,
        options: r.options,
        isRequired: r.isRequired,
      })),
      customAnswers
    );

    if (!dynamicValidation.valid) {
      setCustomErrors(dynamicValidation.errorsById);
      const firstErr = Object.values(dynamicValidation.errorsById)[0];
      toast.error(firstErr || 'Please complete all mandatory campaign requirements.');
      return;
    }
    setCustomErrors({});

    // Pick email cleanly if the Owner configured an EMAIL requirement so existing email dedupe works too
    const emailAnswer = dynamicValidation.structuredAnswers.find(
      (a) => a.inputType === 'EMAIL' && typeof a.value === 'string' && a.value.trim()
    );

    const submissionPayload = {
      ...values,
      email: typeof emailAnswer?.value === 'string' ? emailAnswer.value : values.email,
      customAnswers,
    };

    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info('Application validated cleanly. Connect Supabase to submit to the owner dashboard.');
      return;
    }

    setSubmittingLock(true);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionPayload),
      });
      const data = await res.json();

      if (res.status === 503 && data.disconnected) {
        setSubmittingLock(false);
        setNoticeOpen(true);
        return;
      }

      if (!res.ok || !data.ok) {
        setSubmittingLock(false);
        if (data.requirementErrors && typeof data.requirementErrors === 'object') {
          setCustomErrors(data.requirementErrors as Record<string, string>);
        }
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

  const renderRequirementControl = (req: CampaignRequirement) => {
    const val = customAnswers[req.id];
    const strVal = typeof val === 'string' || typeof val === 'number' ? String(val) : '';
    const errMsg = customErrors[req.id];

    return (
      <div
        key={req.id}
        className="rounded-2xl bg-[#FFFDF9]/90 p-4 border border-[#EAD9CA] space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`req-${req.id}`}
            className="text-xs font-extrabold text-[#1F1A17]"
          >
            {req.title}{' '}
            {req.isRequired ? (
              <span className="text-[#D94524]">*</span>
            ) : (
              <span className="text-[11px] font-semibold text-[#847267]">(Optional)</span>
            )}
          </label>
          <span className="rounded-full bg-[#FAF2EA] px-2 py-0.5 text-[10px] font-bold text-[#665951]">
            {req.isRequired ? 'Mandatory' : 'Optional'}
          </span>
        </div>

        {req.description ? (
          <p className="text-[11px] text-[#665951]">{req.description}</p>
        ) : null}

        {req.inputType === 'SHORT_TEXT' ? (
          <input
            id={`req-${req.id}`}
            type="text"
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder={`Enter ${req.title.toLowerCase()}`}
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'LONG_TEXT' ? (
          <textarea
            id={`req-${req.id}`}
            rows={3}
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder={`Share details for ${req.title.toLowerCase()}`}
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'NUMBER' ? (
          <input
            id={`req-${req.id}`}
            type="number"
            inputMode="numeric"
            min={0}
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder="0"
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'EMAIL' ? (
          <input
            id={`req-${req.id}`}
            type="email"
            inputMode="email"
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder="you@example.com"
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'PHONE' ? (
          <input
            id={`req-${req.id}`}
            type="tel"
            inputMode="tel"
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder="+91 98490 11223"
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'URL' ? (
          <input
            id={`req-${req.id}`}
            type="url"
            inputMode="url"
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            placeholder="https://..."
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'DATE' ? (
          <input
            id={`req-${req.id}`}
            type="date"
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          />
        ) : req.inputType === 'YES_NO' ? (
          <div className="flex items-center gap-3 pt-1">
            {(['Yes', 'No'] as const).map((choice) => {
              const active = strVal === choice;
              return (
                <label
                  key={choice}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-all ${
                    active
                      ? 'border-[#F15A24] bg-[#FFE6D9] text-[#C93B1B]'
                      : 'border-[#E6D4C6] bg-white text-[#433A34] hover:bg-[#FAF2EA]'
                  }`}
                >
                  <input
                    type="radio"
                    name={`req-yesno-${req.id}`}
                    value={choice}
                    checked={active}
                    onChange={() => setRequirementValue(req, choice)}
                    className="h-3.5 w-3.5 accent-[#F15A24]"
                  />
                  {choice}
                </label>
              );
            })}
          </div>
        ) : req.inputType === 'SINGLE_SELECT' ? (
          <select
            id={`req-${req.id}`}
            value={strVal}
            onChange={(e) => setRequirementValue(req, e.target.value)}
            className="clay-inset w-full px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
          >
            <option value="">Select an option...</option>
            {req.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {req.options.map((opt) => {
              const checked = Array.isArray(val) && val.includes(opt);
              return (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    checked
                      ? 'border-[#F15A24] bg-[#FFE6D9] text-[#C93B1B]'
                      : 'border-[#E6D4C6] bg-white text-[#433A34] hover:bg-[#FAF2EA]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMultiOption(req, opt)}
                    className="h-4 w-4 rounded accent-[#F15A24]"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        )}

        {errMsg ? (
          <p className="text-[11px] font-bold text-rose-700">{errMsg}</p>
        ) : null}
      </div>
    );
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
              Direct Application · No Login Required
            </span>
            <span className="rounded-full bg-[#E5F9F1] px-3 py-1 text-[11px] font-extrabold text-[#0A7D53]">
              {formatBudgetModeLabel(campaign.budgetMode)}
            </span>
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1F1A17]">
            {campaign.title}
          </h1>
          <p className="mt-1 text-xs font-bold text-[#665951]">
            {campaign.businessName} · {campaign.platform === 'BOTH' ? 'Instagram & YouTube' : campaign.platform} ·{' '}
            {formatPromotionLabel(campaign.promotionType, campaign.customPromotionType)} ·{' '}
            {formatBudgetSummary(campaign)}
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-8" noValidate>
          {/* 1. Global Mandatory Fields */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              1. Mandatory Creator Information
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
                {errors.fullName ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="mobileNumber"
                  className="block text-xs font-bold text-[#433A34] mb-1.5"
                >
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
                {errors.mobileNumber ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {errors.mobileNumber.message}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          {/* 2. Platform-Specific Social Media Profiles */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              2. Social Media Profile{showYouTubeSection ? 's' : ''}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="instagramUrl"
                  className="block text-xs font-bold text-[#433A34] mb-1.5"
                >
                  Instagram Profile URL *
                </label>
                <input
                  id="instagramUrl"
                  type="url"
                  inputMode="url"
                  {...register('instagramUrl')}
                  placeholder="https://instagram.com/yourhandle"
                  className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                />
                {errors.instagramUrl ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {errors.instagramUrl.message}
                  </p>
                ) : null}
              </div>

              {showInstagramFollowers ? (
                <div>
                  <label
                    htmlFor="instagramFollowers"
                    className="block text-xs font-bold text-[#433A34] mb-1.5"
                  >
                    Instagram Followers {isProfileBased ? '*' : ''}
                  </label>
                  <input
                    id="instagramFollowers"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    {...register('instagramFollowers', { valueAsNumber: true })}
                    placeholder="e.g. 25000"
                    className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                  />
                  {errors.instagramFollowers ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {errors.instagramFollowers.message}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {showYouTubeSection ? (
                <>
                  <div>
                    <label
                      htmlFor="youtubeUrl"
                      className="block text-xs font-bold text-[#433A34] mb-1.5"
                    >
                      YouTube Channel URL {isProfileBased ? '*' : ''}
                    </label>
                    <input
                      id="youtubeUrl"
                      type="url"
                      inputMode="url"
                      {...register('youtubeUrl')}
                      placeholder="https://youtube.com/@yourchannel"
                      className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                    />
                    {errors.youtubeUrl ? (
                      <p className="mt-1 text-[11px] font-bold text-rose-700">
                        {errors.youtubeUrl.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="youtubeSubscribers"
                      className="block text-xs font-bold text-[#433A34] mb-1.5"
                    >
                      YouTube Subscribers {isProfileBased ? '*' : ''}
                    </label>
                    <input
                      id="youtubeSubscribers"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      {...register('youtubeSubscribers', { valueAsNumber: true })}
                      placeholder="e.g. 15000"
                      className="clay-inset w-full px-4 py-3 text-sm sm:text-xs font-semibold text-[#1F1A17] focus:outline-2 focus:outline-[#FF6B4A]"
                    />
                    {errors.youtubeSubscribers ? (
                      <p className="mt-1 text-[11px] font-bold text-rose-700">
                        {errors.youtubeSubscribers.message}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </section>

          {/* 3. Compensation & Pricing Terms */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
              3. Pricing &amp; Compensation Terms
            </h2>
            <div className="clay-card-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#544942]">
                  {formatBudgetModeLabel(campaign.budgetMode)}
                </span>
                <span className="text-lg font-extrabold text-[#0A7D53]">
                  {formatBudgetSummary(campaign)}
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
                    I explicitly accept the fixed campaign budget of{' '}
                    {formatCurrency(campaign.budget)} for the stated deliverables.
                  </span>
                </label>
              ) : campaign.budgetMode === 'NEGOTIABLE' ? (
                <div>
                  <label
                    htmlFor="expectedCharges"
                    className="block text-xs font-bold text-[#433A34] mb-1.5"
                  >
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
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {errors.expectedCharges.message}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl bg-[#FFF4EC] border border-[#F2D5C2] p-3.5 flex items-start gap-2.5 text-xs text-[#433A34]">
                  <Info className="h-4 w-4 text-[#D94524] shrink-0 mt-0.5" />
                  <p className="font-semibold">
                    Compensation will be determined based on the creator&apos;s social media audience and profile. The campaign owner will review your follower/subscriber counts directly.
                  </p>
                </div>
              )}

              {errors.budgetAccepted ? (
                <p className="text-[11px] font-bold text-rose-700">
                  {errors.budgetAccepted.message}
                </p>
              ) : null}
            </div>
          </section>

          {/* 4. Dynamic Owner-Configured Campaign Requirements */}
          {requirements.length > 0 ? (
            <section className="space-y-4">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
                4. Campaign-Specific Requirements
              </h2>
              <div className="space-y-4">
                {requirements.map((req) => renderRequirementControl(req))}
              </div>
            </section>
          ) : null}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E7D9CD] pt-6">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#665951]">
              <ShieldCheck className="h-4 w-4 text-[#0F9D6E] shrink-0" />
              <span>
                Your application is routed privately to {campaign.businessName} and never shown publicly.
              </span>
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
