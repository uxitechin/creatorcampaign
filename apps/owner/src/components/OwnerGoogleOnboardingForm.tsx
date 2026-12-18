'use client';

import React, { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ownerStep1Schema } from '@promo/validations';
import { createBrowserSupabaseClient } from '@promo/supabase';
import { BrandMark, UxitechAttribution } from '@promo/shared-ui';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

type Step1Values = z.input<typeof ownerStep1Schema>;
type Step1Output = z.output<typeof ownerStep1Schema>;

export function OwnerGoogleOnboardingForm({
  email,
  initialFullName,
}: {
  email: string;
  initialFullName: string;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const form = useForm<Step1Values, unknown, Step1Output>({
    resolver: zodResolver(ownerStep1Schema),
    mode: 'onChange',
    defaultValues: {
      fullName: initialFullName,
      businessName: '',
      businessType: 'BRAND',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      websiteUrl: '',
      email,
      phone: '',
    },
  });

  const handleSubmit = async (values: Step1Output) => {
    if (submitLockRef.current || submitting) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch('/api/auth/complete-google-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const payload = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !payload.ok) {
        const msg = payload.error || 'Could not save your business owner profile.';
        setServerError(msg);
        toast.error(msg);
        return;
      }

      toast.success('Business profile completed! Opening Owner Dashboard...');
      window.location.assign(new URL('/dashboard', window.location.origin).toString());
    } catch {
      setServerError('Network error while saving your profile. Please try again.');
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    void form.handleSubmit(handleSubmit)(e);
  };

  const handleSwitchAccount = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      window.location.assign(new URL('/owner/login', window.location.origin).toString());
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-8 sm:py-10">
      <div className="clay-panel w-full max-w-2xl p-6 sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark size="lg" variant="full" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E5F9F1] px-3 py-1 text-[11px] font-extrabold text-[#0A7D53]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Google Verified · {email}
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold text-[#1F1A17]">
            Complete Your Business Owner Profile
          </h1>
          <p className="mt-1.5 text-xs text-[#665951]">
            One last step — enter your business and contact details to activate your Owner Dashboard.
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleFormSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-3.5 rounded-2xl bg-[#FFFDF9]/80 p-4 sm:p-5 border border-[#EAD9CA]">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#C93B1B]">
              Section A · Business Information
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Full Name *</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="text"
                    {...form.register('fullName')}
                    placeholder="Aarav Kulkarni"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {form.formState.errors.fullName ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Business Name *</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="text"
                    {...form.register('businessName')}
                    placeholder="Velvet Brew Studio"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {form.formState.errors.businessName ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.businessName.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Business Type *</label>
                <select
                  {...form.register('businessType')}
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                >
                  <option value="BRAND">Brand / Business</option>
                  <option value="AGENCY">Marketing Agency</option>
                  <option value="COORDINATOR">Campaign Coordinator</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">
                  Business Website (Optional)
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="url"
                    {...form.register('websiteUrl')}
                    placeholder="https://yourbrand.in"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {form.formState.errors.websiteUrl ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.websiteUrl.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1">Business Address *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                <input
                  type="text"
                  {...form.register('addressLine1')}
                  placeholder="Street address, building, or office suite"
                  className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                />
              </div>
              {form.formState.errors.addressLine1 ? (
                <p className="mt-1 text-[11px] font-bold text-rose-700">
                  {form.formState.errors.addressLine1.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1">
                Address Line 2 (Optional)
              </label>
              <input
                type="text"
                {...form.register('addressLine2')}
                placeholder="Floor, landmark, industrial area"
                className="clay-input w-full px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">City *</label>
                <input
                  type="text"
                  {...form.register('city')}
                  placeholder="Hyderabad"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {form.formState.errors.city ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.city.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">State *</label>
                <input
                  type="text"
                  {...form.register('state')}
                  placeholder="Telangana"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {form.formState.errors.state ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.state.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">PIN Code *</label>
                <input
                  type="text"
                  {...form.register('postalCode')}
                  placeholder="500033"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {form.formState.errors.postalCode ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.postalCode.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Country *</label>
                <input
                  type="text"
                  {...form.register('country')}
                  placeholder="India"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {form.formState.errors.country ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.country.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-3.5 rounded-2xl bg-[#FFFDF9]/80 p-4 sm:p-5 border border-[#EAD9CA]">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#C93B1B]">
              Section B · Contact Information
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Work Email *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold bg-[#FAF1E8] text-[#5C4F47]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Mobile Number *</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="tel"
                    {...form.register('phone')}
                    placeholder="+91 98490 11223"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {form.formState.errors.phone ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {form.formState.errors.phone.message}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!form.formState.isValid || submitting}
            className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-xs font-bold disabled:opacity-55"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Activating Business Owner Account...
              </>
            ) : (
              <>
                Save Details &amp; Open Dashboard <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-3 text-center text-xs text-[#665951]">
          <button
            type="button"
            onClick={() => void handleSwitchAccount()}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 font-bold text-[#D94524] hover:underline disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? 'Signing out...' : 'Use a different account'}
          </button>
          <div className="w-full pt-3 border-t border-[#E7D9CD]/70">
            <UxitechAttribution tone="cream" className="w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
