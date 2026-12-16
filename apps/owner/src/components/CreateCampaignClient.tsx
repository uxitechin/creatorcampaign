'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { CampaignCategory } from '@promo/shared-types';
import { createCampaignSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal, OwnerActionButton } from '@promo/shared-ui';
import { PlusCircle, Save, Send } from 'lucide-react';
import { toast } from 'sonner';

type CreateCampaignValues = z.infer<typeof createCampaignSchema>;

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
  const supabaseConnected = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateCampaignValues>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: {
      title: '',
      businessName: defaultBusinessName || '',
      category: categories[0]?.name || 'Food & Cafes',
      description: '',
      platform: 'INSTAGRAM',
      promotionType: 'PAID',
      location: '',
      budget: 8000,
      budgetMode: 'FIXED',
      requiredInfluencerCount: 5,
      startDate: defaultStartDate,
      applicationDeadline: defaultDeadline,
      requiredTimings: 'Evenings 5:00 PM - 8:00 PM IST',
      specialInstructions: '',
      additionalInformation: '',
    },
  });

  const submitCampaign = async (values: CreateCampaignValues, saveAsDraft: boolean) => {
    const label = saveAsDraft ? 'Save Campaign Draft' : 'Submit Campaign for Approval';
    setServerError(null);

    if (!supabaseConnected) {
      setNoticeAction(label);
      setNoticeOpen(true);
      toast.info('Campaign validated cleanly. Connect Supabase to save.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, saveAsDraft }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setServerError(data.error || 'Could not save campaign.');
        toast.error(data.error || 'Could not save campaign.');
        return;
      }

      toast.success(
        saveAsDraft
          ? 'Draft campaign saved!'
          : 'Campaign submitted for Admin approval!'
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
              Define deliverables, budget mode (fixed or negotiable), influencer slots, and timings.
            </p>
          </div>
        </div>

        {serverError ? (
          <div role="alert" className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">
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
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Campaign Title *</label>
              <input
                type="text"
                {...register('title')}
                placeholder="e.g. Winter Espresso Tasting Reels"
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.title ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.title.message}</p> : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Business Name *</label>
              <input
                type="text"
                {...register('businessName')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.businessName ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.businessName.message}</p> : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Promotion Category *</label>
              <select {...register('category')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold">
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Required Social Platform *</label>
              <select {...register('platform')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold">
                <option value="INSTAGRAM">Instagram</option>
                <option value="YOUTUBE">YouTube</option>
                <option value="BOTH">Instagram &amp; YouTube</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Promotion Type *</label>
              <select {...register('promotionType')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold">
                <option value="PAID">Paid</option>
                <option value="HYBRID">Hybrid (Product + Cash)</option>
                <option value="BARTER">Barter / Gifting</option>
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
              {errors.location ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.location.message}</p> : null}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#433A34] mb-1.5">Campaign Description *</label>
            <textarea
              rows={4}
              {...register('description')}
              placeholder="Explain campaign objectives, deliverables, and creator expectations..."
              className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
            />
            {errors.description ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.description.message}</p> : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Campaign Budget (₹) *</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                {...register('budget', { valueAsNumber: true })}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
              {errors.budget ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.budget.message}</p> : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Budget Mode *</label>
              <select {...register('budgetMode')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold">
                <option value="FIXED">Fixed Budget</option>
                <option value="NEGOTIABLE">Negotiable Budget</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Required Influencer Count *</label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                {...register('requiredInfluencerCount', { valueAsNumber: true })}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Campaign Start Date *</label>
              <input type="date" {...register('startDate')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Application Deadline *</label>
              <input type="date" {...register('applicationDeadline')} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Required Timings *</label>
              <input
                type="text"
                {...register('requiredTimings')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Special Instructions</label>
              <textarea
                rows={3}
                {...register('specialInstructions')}
                placeholder="Shot framing, hashtags, dos & don'ts..."
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Additional Information</label>
              <textarea
                rows={3}
                {...register('additionalInformation')}
                placeholder="Product shipping, on-site perks, or review notes..."
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              />
            </div>
          </div>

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
