'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ownerLoginSchema, ownerStep1Schema } from '@promo/validations';
import { createBrowserSupabaseClient, isSupabaseConfigured } from '@promo/supabase';
import { BrandMark, DisconnectedNoticeModal, UxitechAttribution } from '@promo/shared-ui';
import {
  ArrowRight,
  Building2,
  Eye,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { OwnerOtpVerifyPanel } from './OwnerOtpVerifyPanel';
import { OwnerPasswordStepPanel } from './OwnerPasswordStepPanel';

type LoginValues = z.infer<typeof ownerLoginSchema>;
type Step1Values = z.input<typeof ownerStep1Schema>;
type Step1Output = z.output<typeof ownerStep1Schema>;

const PENDING_STORAGE_KEY = 'cc_owner_pending_reg_v1';

const STEP1_DEFAULTS: Step1Output = {
  fullName: '',
  businessName: '',
  businessType: 'BRAND',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  websiteUrl: '',
  email: '',
  phone: '',
};

const REGISTRATION_STEPS = [
  { key: 'details', num: '01', label: 'Business Details' },
  { key: 'otp', num: '02', label: 'Email Verification' },
  { key: 'password', num: '03', label: 'Create Password' },
] as const;

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

function OwnerAuthFormInner({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const authErrorParam = searchParams.get('error');

  const [noticeOpen, setNoticeOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    authErrorParam === 'unauthorized'
      ? 'This account does not have active Business Owner access.'
      : null
  );
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySending, setRecoverySending] = useState(false);
  const [loading, setLoading] = useState(false);

  const [regStep, setRegStep] = useState<'details' | 'otp' | 'password' | 'complete'>('details');
  const [savedStep1, setSavedStep1] = useState<Step1Output>(STEP1_DEFAULTS);
  const [otpPending, setOtpPending] = useState<{
    email: string;
    maskedEmail: string;
    otpLength: number;
    cooldownSeconds: number;
  } | null>(null);

  const submitLockRef = useRef(false);
  const supabaseConnected = isSupabaseConfigured();

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(ownerLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<Step1Values, unknown, Step1Output>({
    resolver: zodResolver(ownerStep1Schema),
    mode: 'onChange',
    defaultValues: STEP1_DEFAULTS,
  });

  // Restore active Step 3 session or pending non-sensitive Step 2 state across browser refreshes
  useEffect(() => {
    if (mode !== 'register' || !supabaseConnected) return;
    let cancelled = false;

    const restoreState = async () => {
      try {
        const res = await fetch('/api/auth/registration-session', { cache: 'no-store' });
        if (!cancelled && res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            verifiedPending?: boolean;
            maskedEmail?: string;
            step1?: Step1Output;
          };
          if (data.verifiedPending && data.step1) {
            setSavedStep1(data.step1);
            registerForm.reset(data.step1);
            setOtpPending({
              email: data.step1.email,
              maskedEmail: data.maskedEmail || 'your verified email',
              otpLength: 6,
              cooldownSeconds: 0,
            });
            setRegStep('password');
            return;
          }
        }
      } catch {
        // Ignore transient network errors on initial restore
      }

      if (cancelled || typeof window === 'undefined') return;
      try {
        const raw = window.sessionStorage.getItem(PENDING_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          step?: 'otp';
          step1?: Step1Output;
          otpPending?: {
            email: string;
            maskedEmail: string;
            otpLength: number;
            cooldownSeconds: number;
          };
        };
        if (parsed.step === 'otp' && parsed.step1 && parsed.otpPending) {
          setSavedStep1(parsed.step1);
          registerForm.reset(parsed.step1);
          setOtpPending(parsed.otpPending);
          setRegStep('otp');
        }
      } catch {
        window.sessionStorage.removeItem(PENDING_STORAGE_KEY);
      }
    };

    void restoreState();
    return () => {
      cancelled = true;
    };
  }, [mode, registerForm, supabaseConnected]);

  const handleDisconnectedAttempt = (action: string) => {
    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info(`${action} requires Supabase credentials.`);
      return true;
    }
    return false;
  };

  const handleLoginFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    void loginForm.handleSubmit(onLoginSubmit)(e);
  };

  const handleStep1FormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    void registerForm.handleSubmit(onStep1Submit)(e);
  };

  const onLoginSubmit = async (values: LoginValues) => {
    if (submitLockRef.current || loading) return;
    if (handleDisconnectedAttempt('Owner Login')) return;

    submitLockRef.current = true;
    setLoading(true);
    setServerError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: values.email.trim(),
          password: values.password,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        const msg = payload.error || 'Invalid email or password.';
        setServerError(msg);
        toast.error(msg);
        return;
      }

      toast.success('Signed in to Business Owner portal.');
      router.push(nextPath);
      router.refresh();
    } catch {
      setServerError('Network error while signing in. Please try again.');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  const onStep1Submit = async (values: Step1Output) => {
    if (submitLockRef.current || loading) return;
    if (handleDisconnectedAttempt('Business Owner Registration')) return;

    submitLockRef.current = true;
    setLoading(true);
    setServerError(null);

    const normalizedValues: Step1Output = {
      ...values,
      fullName: values.fullName.trim(),
      businessName: values.businessName.trim(),
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2?.trim() || '',
      city: values.city.trim(),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country.trim(),
      websiteUrl: values.websiteUrl?.trim() || '',
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
    };

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizedValues),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        error?: string;
        otpLength?: number;
        maskedEmail?: string;
        cooldownSeconds?: number;
      };

      if (!response.ok || !payload.ok) {
        const msg =
          response.status === 429 || payload.code === 'RATE_LIMITED'
            ? 'Registration emails are temporarily limited. Please try again later.'
            : payload.error || 'Could not send email verification code.';
        setServerError(msg);
        toast.error(msg);
        return;
      }

      const pendingOtp = {
        email: normalizedValues.email,
        maskedEmail: payload.maskedEmail || 'your email address',
        otpLength: payload.otpLength ?? 6,
        cooldownSeconds: payload.cooldownSeconds ?? 30,
      };

      setSavedStep1(normalizedValues);
      setOtpPending(pendingOtp);
      setRegStep('otp');

      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(
          PENDING_STORAGE_KEY,
          JSON.stringify({ step: 'otp', step1: normalizedValues, otpPending: pendingOtp })
        );
      }

      toast.success('Verification code sent to your business email!');
    } catch {
      setServerError('Network error while sending verification code. Please try again.');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  const handleSendRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) {
      toast.error('Enter your registered email address.');
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setRecoverySending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        toast.error(error.message);
      } else {
        toast.success('If an account exists for this email, a reset link has been sent.');
        setForgotOpen(false);
      }
    } finally {
      setRecoverySending(false);
    }
  };

  const activeStepIndex =
    regStep === 'details' ? 0 : regStep === 'otp' ? 1 : regStep === 'password' ? 2 : 3;

  const cardWidthClass =
    mode === 'register' && regStep === 'details' ? 'max-w-2xl' : 'max-w-md';

  const headerTitle =
    mode === 'login'
      ? 'Business Owner Sign In'
      : regStep === 'complete'
      ? 'Account Verified'
      : 'Create Your Business Account';

  const headerSubtitle =
    mode === 'login'
      ? 'Manage promotional campaigns and review creator applications.'
      : regStep === 'details'
      ? 'Set up your business profile to start publishing promotional campaigns.'
      : regStep === 'otp'
      ? 'Step 2 of 3 · Verify your registered business email address.'
      : regStep === 'password'
      ? 'Step 3 of 3 · Create a strong password for your Owner Dashboard.'
      : 'Registration complete · Sign in to open your Business Owner Dashboard.';

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-8 sm:py-10">
      <div className={`clay-panel w-full ${cardWidthClass} p-6 sm:p-9 transition-all duration-200`}>
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark size="lg" variant="full" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
            CREATORS CAMPAIGN · Business Owner
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold text-[#1F1A17]">{headerTitle}</h1>
          <p className="mt-1.5 text-xs text-[#665951]">{headerSubtitle}</p>
        </div>

        {/* 3-Step Progress Indicator */}
        {mode === 'register' && regStep !== 'complete' ? (
          <nav
            aria-label="Registration progress"
            className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF1E8] p-2 border border-[#ECD9C9]"
          >
            {REGISTRATION_STEPS.map((item, idx) => {
              const isCurrent = idx === activeStepIndex;
              const isCompleted = idx < activeStepIndex;
              return (
                <div
                  key={item.key}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-center transition-all ${
                    isCurrent
                      ? 'bg-white text-[#D94524] shadow-[0_4px_12px_rgba(241,90,36,0.14)] ring-1 ring-[#F15A24]/30'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-[#847267]'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                      isCurrent
                        ? 'bg-[#F15A24] text-white'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#E5D3C4] text-[#5C4F47]'
                    }`}
                  >
                    {isCompleted ? '✓' : item.num}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-extrabold leading-tight">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </nav>
        ) : null}

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700"
          >
            {serverError}
          </div>
        ) : null}

        {mode === 'login' ? (
          forgotOpen ? (
            <form onSubmit={handleSendRecovery} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Account Email for Password Reset
                </label>
                <input
                  type="email"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="owner@company.com"
                  className="clay-input w-full px-4 py-2.5 text-xs font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={recoverySending}
                className="clay-btn-primary w-full py-3 text-xs font-bold disabled:opacity-60"
              >
                {recoverySending ? 'Sending Reset Link...' : 'Send Recovery Email'}
              </button>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="clay-btn-secondary w-full py-2.5 text-xs font-bold"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginFormSubmit} className="mt-7 space-y-4" noValidate>
              <div>
                <label htmlFor="owner-email" className="block text-xs font-bold text-[#433A34] mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
                  <input
                    id="owner-email"
                    type="email"
                    {...loginForm.register('email')}
                    placeholder="owner@company.com"
                    className="clay-input w-full pl-10 pr-4 py-2.5 text-sm sm:text-xs font-semibold"
                  />
                </div>
                {loginForm.formState.errors.email ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {loginForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="owner-password" className="block text-xs font-bold text-[#433A34]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-[11px] font-bold text-[#D94524] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
                  <input
                    id="owner-password"
                    type="password"
                    {...loginForm.register('password')}
                    placeholder="••••••••"
                    className="clay-input w-full pl-10 pr-4 py-2.5 text-sm sm:text-xs font-semibold"
                  />
                </div>
                {loginForm.formState.errors.password ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {loginForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="clay-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Signing In...
                  </>
                ) : (
                  <>
                    Sign In to Owner Portal <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )
        ) : regStep === 'otp' && otpPending ? (
          <OwnerOtpVerifyPanel
            email={otpPending.email}
            maskedEmail={otpPending.maskedEmail}
            initialOtpLength={otpPending.otpLength}
            initialCooldownSeconds={otpPending.cooldownSeconds}
            onChangeEmail={() => {
              setServerError(null);
              if (typeof window !== 'undefined') {
                window.sessionStorage.removeItem(PENDING_STORAGE_KEY);
              }
              setRegStep('details');
            }}
            onVerified={() => {
              setServerError(null);
              if (typeof window !== 'undefined') {
                window.sessionStorage.removeItem(PENDING_STORAGE_KEY);
              }
              setRegStep('password');
            }}
          />
        ) : regStep === 'password' ? (
          <OwnerPasswordStepPanel
            maskedEmail={otpPending?.maskedEmail || 'your verified email'}
            step1Data={savedStep1}
            onComplete={() => {
              setServerError(null);
              registerForm.reset(STEP1_DEFAULTS);
              if (typeof window !== 'undefined') {
                window.sessionStorage.removeItem(PENDING_STORAGE_KEY);
              }
              setRegStep('complete');
            }}
            onRestartRequested={() => {
              if (typeof window !== 'undefined') {
                window.sessionStorage.removeItem(PENDING_STORAGE_KEY);
              }
              setRegStep('details');
            }}
          />
        ) : regStep === 'complete' ? (
          <div className="otp-step-enter mt-7 space-y-5 text-center">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 shadow-[0_10px_24px_rgba(16,185,129,0.12)]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-[0_8px_18px_rgba(5,150,105,0.28)]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 fill-none stroke-white stroke-[2.5]"
                  aria-hidden="true"
                >
                  <path
                    d="M5 13l4 4L19 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="otp-check-path"
                  />
                </svg>
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-emerald-950">
                Your Business Account Has Been Created!
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                Your email has been verified and your business profile is ready.
              </p>
            </div>
            <Link
              href="/owner/login"
              className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-bold"
            >
              Continue to Sign In <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleStep1FormSubmit} className="mt-6 space-y-5" noValidate>
            {/* Section A: Business Information */}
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
                      {...registerForm.register('fullName')}
                      placeholder="Aarav Kulkarni"
                      className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  {registerForm.formState.errors.fullName ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.fullName.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">
                    Business Name *
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                    <input
                      type="text"
                      {...registerForm.register('businessName')}
                      placeholder="Velvet Brew Studio"
                      className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  {registerForm.formState.errors.businessName ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.businessName.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">
                    Business Type *
                  </label>
                  <select
                    {...registerForm.register('businessType')}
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
                      {...registerForm.register('websiteUrl')}
                      placeholder="https://yourbrand.in"
                      className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  {registerForm.formState.errors.websiteUrl ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.websiteUrl.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">
                  Business Address *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="text"
                    {...registerForm.register('addressLine1')}
                    placeholder="Street address, building, or office suite"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {registerForm.formState.errors.addressLine1 ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">
                    {registerForm.formState.errors.addressLine1.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">
                  Address Line 2 (Optional)
                </label>
                <input
                  type="text"
                  {...registerForm.register('addressLine2')}
                  placeholder="Floor, landmark, industrial area"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">City *</label>
                  <input
                    type="text"
                    {...registerForm.register('city')}
                    placeholder="Hyderabad"
                    className="clay-input w-full px-3 py-2 text-xs font-semibold"
                  />
                  {registerForm.formState.errors.city ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.city.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">State *</label>
                  <input
                    type="text"
                    {...registerForm.register('state')}
                    placeholder="Telangana"
                    className="clay-input w-full px-3 py-2 text-xs font-semibold"
                  />
                  {registerForm.formState.errors.state ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.state.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">PIN Code *</label>
                  <input
                    type="text"
                    {...registerForm.register('postalCode')}
                    placeholder="500033"
                    className="clay-input w-full px-3 py-2 text-xs font-semibold"
                  />
                  {registerForm.formState.errors.postalCode ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.postalCode.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">Country *</label>
                  <input
                    type="text"
                    {...registerForm.register('country')}
                    placeholder="India"
                    className="clay-input w-full px-3 py-2 text-xs font-semibold"
                  />
                  {registerForm.formState.errors.country ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.country.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Section B: Contact Information */}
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
                      {...registerForm.register('email')}
                      placeholder="owner@brand.in"
                      className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  {registerForm.formState.errors.email ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.email.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#433A34] mb-1">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                    <input
                      type="tel"
                      {...registerForm.register('phone')}
                      placeholder="+91 98490 11223"
                      className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  {registerForm.formState.errors.phone ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                      {registerForm.formState.errors.phone.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!registerForm.formState.isValid || loading}
              className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-xs font-bold disabled:opacity-55"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending Verification Code...
                </>
              ) : (
                <>
                  Continue – Verify Email <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {!supabaseConnected ? (
          <div className="mt-5 border-t border-[#E7D9CD] pt-4">
            <Link
              href="/dashboard"
              className="clay-btn-secondary flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold text-[#C93B1B]"
            >
              <Eye className="h-3.5 w-3.5" /> Inspect Owner Dashboard (UI Preview)
            </Link>
          </div>
        ) : null}

        <div className="mt-5 text-center text-xs text-[#665951]">
          {mode === 'login' ? (
            <>
              New business owner?{' '}
              <Link href="/owner/register" className="font-bold text-[#D94524] hover:underline">
                Create Account
              </Link>
            </>
          ) : (
            <>
              Already registered?{' '}
              <Link href="/owner/login" className="font-bold text-[#D94524] hover:underline">
                Sign In
              </Link>
            </>
          )}
          <div className="mt-3 pt-3 border-t border-[#E7D9CD]/70">
            <UxitechAttribution tone="cream" className="w-full" />
          </div>
        </div>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel={mode === 'login' ? 'Owner Sign In' : 'Owner Registration'}
        variant="clay"
      />
    </div>
  );
}

export function OwnerAuthForm({ mode }: { mode: 'login' | 'register' }) {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs text-[#665951]">Loading sign in...</div>}>
      <OwnerAuthFormInner mode={mode} />
    </Suspense>
  );
}
