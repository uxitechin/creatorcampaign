'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { CampaignCategory } from '@promo/shared-types';
import { createCampaignSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal, OwnerActionButton } from '@promo/shared-ui';
import { Info, PlusCircle, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  CampaignRequirementsBuilder,
  type EditableRequirement,
} from './CampaignRequirementsBuilder';

type CreateCampaignInput = z.input<typeof createCampaignSchema>;
type CreateCampaignOutput = z.output<typeof createCampaignSchema>;

export function CreateCampaignClient({
  defaultBusinessName,
  categories,
  defaultStartDate,
  defaultDeadline,
}: {
  defaultBusinessName: string;
  categories: CampaignCategory[];
  defaultStartDate: string;
  defaultDeadline: string;
}) {
  const router = useRouter();
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeAction, setNoticeAction] = useState('Submit Campaign');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [requirements, setRequirements] = useState<EditableRequirement[]>([]);
  const [reqErrors, setReqErrors] = useState<Record<number, string>>({});
  const supabaseConnected = isSupabaseConfigured();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CreateCampaignInput, unknown, CreateCampaignOutput>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: {
      title: '',
      businessName: defaultBusinessName || '',
      category: categories[0]?.name || 'Food & Cafes',
      description: '',
      platform: 'INSTAGRAM',
      promotionType: 'PAID',
      customPromotionType: '',
      location: '',
      budget: 8000,
      budgetMax: null,
      budgetMode: 'FIXED',
      requiredInfluencerCount: 5,
      startDate: defaultStartDate,
      applicationDeadline: defaultDeadline,
      requiredTimings: 'Evenings 5:00 PM - 8:00 PM IST',
      specialInstructions: '',
      additionalInformation: '',
      requirements: [],
    },
  });

  const promotionType = useWatch({ control, name: 'promotionType' });
  const budgetMode = useWatch({ control, name: 'budgetMode' });

  const validateBuilderRequirements = (): { ok: boolean; normalized: EditableRequirement[] } => {
    const nextErrors: Record<number, string> = {};
    const normalized = requirements.map((req, idx) => {
      const cleanTitle = req.title.trim();
      const cleanOpts = Array.from(new Set(req.options.map((o) => o.trim()).filter(Boolean)));
      if (cleanTitle.length < 2) {
        nextErrors[idx] = 'Enter a requirement title (minimum 2 characters) or delete this card.';
      } else if (
        (req.inputType === 'SINGLE_SELECT' || req.inputType === 'MULTI_SELECT') &&
        cleanOpts.length < 2
      ) {
        nextErrors[idx] = 'Add at least 2 distinct options for this select field.';
      }
      return {
        ...req,
        title: cleanTitle,
        description: req.description.trim(),
        options: cleanOpts,
        displayOrder: idx,
      };
    });

    setReqErrors(nextErrors);
    return { ok: Object.keys(nextErrors).length === 0, normalized };
  };

  const submitCampaign = async (values: CreateCampaignOutput, saveAsDraft: boolean) => {
    const label = saveAsDraft ? 'Save Campaign Draft' : 'Submit Campaign for Approval';
    setServerError(null);

    const reqCheck = validateBuilderRequirements();
    if (!reqCheck.ok) {
      toast.error('Please review your custom campaign requirements.');
      return;
    }

    const payload = {
      ...values,
      customPromotionType: values.promotionType === 'CUSTOM' ? values.customPromotionType.trim() : '',
      budget: values.budgetMode === 'PROFILE_BASED' ? 0 : values.budget,
      budgetMax:
        values.budgetMode === 'NEGOTIABLE' && values.budgetMax && values.budgetMax > 0
          ? values.budgetMax
          : null,
      requirements: reqCheck.normalized,
      saveAsDraft,
    };

    if (!supabaseConnected) {
      setNoticeAction(label);
      setNoticeOpen(true);
      toast.info('Campaign & custom requirements validated cleanly. Connect Supabase to save.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setServerError(data.error || 'Could not save campaign.');
        toast.error(data.error || 'Could not save campaign.');
        return;
      }

      toast.success(
        saveAsDraft ? 'Draft campaign saved!' : 'Campaign submitted for Admin approval!'
      );
      router.push(`/campaigns/${data.campaign.id}`);
      router.refresh();
    } catch {
      setServerError('Network error while creating campaign.');
      toast.error('Network error while creating campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="clay-panel p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
            <PlusCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#1F1A17]">Create Campaign</h1>
            <p className="text-xs text-[#665951]">
              Configure promotion type, compensation model, creator slots, and custom application requirements.
            </p>
          </div>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700"
          >
            {serverError}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit((vals) => submitCampaign(vals, false))}
          className="mt-7 space-y-6"
          noValidate
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Campaign Title *
              </label>
              <input
                type="text"
                {...register('title')}
                placeholder="e.g. Winter Espresso Tasting Reels"
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.title ? (
                <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.title.message}</p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Business Name *
              </label>
              <input
                type="text"
                {...register('businessName')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.businessName ? (
                <p className="mt-1 text-[11px] font-bold text-rose-700">
                  {errors.businessName.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Promotion Category *
              </label>
              <select
                {...register('category')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Required Social Platform *
              </label>
              <select
                {...register('platform')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="YOUTUBE">YouTube</option>
                <option value="BOTH">Instagram &amp; YouTube</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Promotion Type *
              </label>
              <select
                {...register('promotionType')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              >
                <option value="PAID">Paid</option>
                <option value="BARTER">Barter</option>
                <option value="PRODUCT">Product</option>
                <option value="CUSTOM">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Location *</label>
              <input
                type="text"
                {...register('location')}
                placeholder="e.g. Hyderabad or Pan-India (Remote)"
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.location ? (
                <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.location.message}</p>
              ) : null}
            </div>
          </div>

          {promotionType === 'CUSTOM' ? (
            <div className="rounded-2xl bg-[#FFF4EC] border border-[#F2D5C2] p-4">
              <label className="block text-xs font-bold text-[#C93B1B] mb-1.5">
                Custom Promotion Type *
              </label>
              <input
                type="text"
                {...register('customPromotionType')}
                placeholder="e.g. Event Invitation, Product Review, Service Exchange, Brand Ambassador Collaboration"
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.customPromotionType ? (
                <p className="mt-1 text-[11px] font-bold text-rose-700">
                  {errors.customPromotionType.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-bold text-[#433A34] mb-1.5">
              Campaign Description *
            </label>
            <textarea
              rows={4}
              {...register('description')}
              placeholder="Explain campaign objectives, deliverables, and creator expectations..."
              className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
            />
            {errors.description ? (
              <p className="mt-1 text-[11px] font-bold text-rose-700">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          {/* Budget Mode & Compensation */}
          <div className="rounded-2xl border border-[#EAD9CA] bg-[#FFFDF9]/85 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1.5">Budget Mode *</label>
                <select
                  {...register('budgetMode', {
                    onChange: (e) => {
                      if (e.target.value === 'PROFILE_BASED') {
                        setValue('budget', 0);
                        setValue('budgetMax', null);
                      }
                    },
                  })}
                  className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
                >
                  <option value="FIXED">FIXED BUDGET</option>
                  <option value="NEGOTIABLE">NEGOTIABLE BUDGET</option>
                  <option value="PROFILE_BASED">BUDGET BASED ON PROFILE</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Required Influencer Count *
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  {...register('requiredInfluencerCount', { valueAsNumber: true })}
                  className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
                />
              </div>
            </div>

            {budgetMode === 'FIXED' ? (
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Fixed Budget Amount (₹) *
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  {...register('budget', { valueAsNumber: true })}
                  className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
                />
                {errors.budget ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.budget.message}</p>
                ) : null}
              </div>
            ) : budgetMode === 'NEGOTIABLE' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                    Indicative Budget / Min Range (₹) *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    {...register('budget', { valueAsNumber: true })}
                    placeholder="e.g. 5000"
                    className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
                  />
                  {errors.budget ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.budget.message}</p>
                  ) : null}
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                    Upper Budget Range (₹, Optional)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    {...register('budgetMax', {
                      setValueAs: (v) => (v === '' || Number.isNaN(Number(v)) ? null : Number(v)),
                    })}
                    placeholder="e.g. 15000"
                    className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
                  />
                  {errors.budgetMax ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {errors.budgetMax.message}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FFF4EC] border border-[#F2D5C2] p-4 flex items-start gap-3 text-xs text-[#433A34]">
                <Info className="h-4 w-4 text-[#D94524] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#1F1A17]">
                    Compensation will be determined based on the creator&apos;s social media audience and profile.
                  </p>
                  <p className="mt-1 text-[11px] text-[#665951]">
                    Creators applying will be required to share their audience follower/subscriber counts for your selected platforms so you can evaluate and decide compensation independently.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Campaign Start Date *
              </label>
              <input
                type="date"
                {...register('startDate')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Application Deadline *
              </label>
              <input
                type="date"
                {...register('applicationDeadline')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Required Timings *
              </label>
              <input
                type="text"
                {...register('requiredTimings')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Special Instructions
              </label>
              <textarea
                rows={3}
                {...register('specialInstructions')}
                placeholder="Shot framing, hashtags, dos & don'ts..."
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                Additional Information
              </label>
              <textarea
                rows={3}
                {...register('additionalInformation')}
                placeholder="Product shipping, on-site perks, or review notes..."
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>
          </div>

          {/* Custom Campaign Requirements Builder */}
          <CampaignRequirementsBuilder
            requirements={requirements}
            onChange={(next) => {
              setRequirements(next);
              setReqErrors({});
            }}
            validationErrors={reqErrors}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 border-t border-[#E7D9CD] pt-5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit((vals) => submitCampaign(vals, true))}
              className="clay-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 px-5 py-3 text-xs font-bold disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> Save Draft
            </button>
            <OwnerActionButton
              type="submit"
              disabled={submitting}
              icon={<Send className="h-3.5 w-3.5 text-white" />}
              size="md"
              className="w-full sm:w-auto"
            >
              {submitting ? 'Submitting...' : 'Create Campaign'}
            </OwnerActionButton>
          </div>
        </form>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel={noticeAction}
        variant="clay"
      />
    </div>
  );
}
