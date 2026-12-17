'use client';

import React, { Suspense, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ownerLoginSchema, ownerRegisterSchema } from '@promo/validations';
import { createBrowserSupabaseClient, isSupabaseConfigured } from '@promo/supabase';
import { BrandMark, DisconnectedNoticeModal, UxitechAttribution } from '@promo/shared-ui';
import { Lock, Mail, User, Building2, Phone, MapPin, ArrowRight, Eye, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { OwnerOtpVerifyPanel } from './OwnerOtpVerifyPanel';

type LoginValues = z.infer<typeof ownerLoginSchema>;
type RegisterValues = z.infer<typeof ownerRegisterSchema>;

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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [regStep, setRegStep] = useState<'form' | 'otp' | 'complete'>('form');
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

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(ownerRegisterSchema),
    defaultValues: {
      fullName: '',
      businessName: '',
      businessType: 'BRAND',
      email: '',
      phone: '',
      city: '',
      password: '',
      confirmPassword: '',
    },
  });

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

  const handleRegisterFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    void registerForm.handleSubmit(onRegisterSubmit)(e);
  };

  const onLoginSubmit = async (values: LoginValues) => {
    if (submitLockRef.current || loading) return;
    if (handleDisconnectedAttempt('Owner Login')) return;

    submitLockRef.current = true;
    setLoading(true);
    setServerError(null);
    setSuccessMessage(null);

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

  const onRegisterSubmit = async (values: RegisterValues) => {
    if (submitLockRef.current || loading) return;
    if (handleDisconnectedAttempt('Business Owner Registration')) return;

    submitLockRef.current = true;
    setLoading(true);
    setServerError(null);
    setSuccessMessage(null);

    try {
      const normalizedEmail = values.email.trim().toLowerCase();
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: values.fullName.trim(),
          businessName: values.businessName.trim(),
          businessType: values.businessType,
          email: normalizedEmail,
          phone: values.phone.trim(),
          city: values.city.trim(),
          password: values.password,
          confirmPassword: values.confirmPassword,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        error?: string;
        message?: string;
        otpLength?: number;
        maskedEmail?: string;
        cooldownSeconds?: number;
      };

      if (!response.ok || !payload.ok) {
        const msg =
          response.status === 429 || payload.code === 'RATE_LIMITED'
            ? 'Registration emails are temporarily limited. Please try again later.'
            : payload.error || 'Could not complete registration.';
        setServerError(msg);
        toast.error(msg);
        return;
      }

      setOtpPending({
        email: normalizedEmail,
        maskedEmail: payload.maskedEmail || 'your email address',
        otpLength: payload.otpLength ?? 6,
        cooldownSeconds: payload.cooldownSeconds ?? 30,
      });
      setRegStep('otp');
      toast.success('Verification code sent! Check your email inbox.');
    } catch {
      setServerError('Network error while creating your account. Please try again.');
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

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-10">
      <div className="clay-panel w-full max-w-md p-7 sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark size="lg" tone="orange" />
          </div>
          <span className="mt-4 inline-block rounded-full bg-[#FFE6D9] px-3 py-1 text-[11px] font-extrabold text-[#C93B1B]">
            CREATORS CAMPAIGN · Business Owner
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold text-[#1F1A17]">
            {mode === 'login' ? 'Business Owner Sign In' : 'Create Business Owner Account'}
          </h1>
          <p className="mt-1.5 text-xs text-[#665951]">
            {mode === 'login'
              ? 'Manage promotional campaigns and review creator applications.'
              : 'Register your brand or agency to publish promotional campaigns.'}
          </p>
        </div>

        {serverError ? (
          <div role="alert" className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">
            {serverError}
          </div>
        ) : null}

        {successMessage ? (
          <div role="status" className="mt-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
            <span>{successMessage}</span>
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
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{loginForm.formState.errors.email.message}</p>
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
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{loginForm.formState.errors.password.message}</p>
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
              setRegStep('form');
            }}
            onVerified={() => {
              setServerError(null);
              registerForm.reset();
              setRegStep('complete');
            }}
          />
        ) : regStep === 'complete' ? (
          <div className="mt-7 space-y-5 text-center">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="mt-3 text-base font-extrabold text-emerald-950">
                Your Business Owner account has been created successfully.
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                Your email is verified and your Business Owner profile is active. Sign in with your registered email and password to launch campaigns.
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
          <form onSubmit={handleRegisterFormSubmit} className="mt-7 space-y-3.5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Full Name</label>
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
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.fullName.message}</p>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Business Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="text"
                    {...registerForm.register('businessName')}
                    placeholder="Velvet Brew"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {registerForm.formState.errors.businessName ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.businessName.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Business Type</label>
                <select {...registerForm.register('businessType')} className="clay-input w-full px-3 py-2 text-xs font-semibold">
                  <option value="BRAND">Brand / Business</option>
                  <option value="AGENCY">Marketing Agency</option>
                  <option value="COORDINATOR">Campaign Coordinator</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">City</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-[#847267]" />
                  <input
                    type="text"
                    {...registerForm.register('city')}
                    placeholder="Hyderabad"
                    className="clay-input w-full pl-9 pr-3 py-2 text-xs font-semibold"
                  />
                </div>
                {registerForm.formState.errors.city ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.city.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Work Email</label>
                <input
                  type="email"
                  {...registerForm.register('email')}
                  placeholder="name@brand.in"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {registerForm.formState.errors.email ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.email.message}</p>
                ) : null}
              </div>
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Mobile Number</label>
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
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.phone.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Password</label>
                <input
                  type="password"
                  {...registerForm.register('password')}
                  placeholder="Min 8 chars, letter & number"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {registerForm.formState.errors.password ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.password.message}</p>
                ) : null}
              </div>
              <div>
                <label className="block text-xs font-bold text-[#433A34] mb-1">Confirm Password</label>
                <input
                  type="password"
                  {...registerForm.register('confirmPassword')}
                  placeholder="Re-enter password"
                  className="clay-input w-full px-3 py-2 text-xs font-semibold"
                />
                {registerForm.formState.errors.confirmPassword ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-700">{registerForm.formState.errors.confirmPassword.message}</p>
                ) : null}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="clay-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending Verification Code...
                </>
              ) : (
                <>
                  Create Account &amp; Send OTP <ArrowRight className="h-4 w-4" />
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
