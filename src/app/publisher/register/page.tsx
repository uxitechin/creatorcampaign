'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Megaphone,
  ArrowRight,
  Lock,
  Mail,
  User,
  Building2,
  Briefcase,
  Users,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { PublisherType } from '@/types';

export default function PublisherRegisterPage() {
  const router = useRouter();
  const { registerPublisher, verifySignupOtp, resendSignupOtp, loginWithGoogle } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Account
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Step 2: Publisher Type & Organization Name
  const [publisherType, setPublisherType] = useState<PublisherType>('BRAND');
  const [orgName, setOrgName] = useState('');

  // Step 3: Email OTP Verification
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      toast.error('Please enter all required fields.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setStep(2);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName) {
      toast.error('Please specify your organization or brand name.');
      return;
    }

    setLoading(true);
    const res = await registerPublisher(fullName, email, orgName, publisherType, password);
    setLoading(false);

    if (!res.success) {
      toast.error(res.message || 'Registration failed.');
      return;
    }

    if (res.needsConfirmation) {
      toast.success(res.message || 'Verification OTP sent to your email.');
      setStep(3);
      return;
    }

    toast.success('Publisher account activated! Welcome to your workspace.');
    router.push('/publisher/dashboard');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await verifySignupOtp(email, otp);
    setLoading(false);

    if (!res.success) {
      toast.error(res.message || 'Invalid verification code.');
      return;
    }

    toast.success('Email verified! Your Publisher workspace is active.');
    router.push('/publisher/dashboard');
  };

  const handleResendOtp = async () => {
    setResending(true);
    const res = await resendSignupOtp(email);
    setResending(false);
    if (res.success) {
      toast.info(res.message || 'Verification email resent.');
    } else {
      toast.error(res.message || 'Could not resend verification code.');
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    const res = await loginWithGoogle('PUBLISHER', '/publisher/dashboard');
    if (!res.success) {
      setLoading(false);
      toast.error(res.message || 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-200 mb-3">
            {step === 3 ? <KeyRound className="h-6 w-6" /> : <Megaphone className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {step === 3 ? 'Verify Your Work Email' : 'Campaign Publisher Sign Up'}
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            {step === 3
              ? `We sent a verification code to ${email}. Enter the code below (or click the link in your email) to activate your workspace.`
              : 'For Brands, Marketing Agencies, and Independent Campaign Coordinators.'}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-6 text-xs font-semibold">
          <span
            className={`rounded-full px-3 py-1 flex items-center gap-1 ${
              step === 1
                ? 'bg-indigo-600 text-white'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {step > 1 && <CheckCircle2 className="h-3.5 w-3.5" />} 1. Account
          </span>
          <span className="text-slate-300">&rarr;</span>
          <span
            className={`rounded-full px-3 py-1 flex items-center gap-1 ${
              step === 2
                ? 'bg-indigo-600 text-white'
                : step === 3
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            {step === 3 && <CheckCircle2 className="h-3.5 w-3.5" />} 2. Business
          </span>
          <span className="text-slate-300">&rarr;</span>
          <span
            className={`rounded-full px-3 py-1 ${
              step === 3 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
            }`}
          >
            3. Verify Email
          </span>
        </div>

        {/* STEP 1: Basic Credentials */}
        {step === 1 && (
          <form onSubmit={handleNextStep} className="space-y-4">
            {/* Google One-Click Auth */}
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              type="button"
              className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-2.5 px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors mb-4"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="relative my-4 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Or register with corporate email
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Full Name *</label>
              <div className="relative">
                <User className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Rohan Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email Address *</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-700 transition-colors"
              >
                Continue to Organization Details &rarr;
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: Publisher Type Selection */}
        {step === 2 && (
          <form onSubmit={handleFinalSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Select Your Publisher Account Type *
              </label>
              <div className="space-y-2">
                {[
                  {
                    type: 'BRAND' as const,
                    title: 'Brand / Direct Business',
                    desc: 'Promote your own products, apps, store launches, and services.',
                    icon: Building2,
                  },
                  {
                    type: 'AGENCY' as const,
                    title: 'Marketing & Influencer Agency',
                    desc: 'Manage campaigns on behalf of multiple client brands and accounts.',
                    icon: Briefcase,
                  },
                  {
                    type: 'COORDINATOR' as const,
                    title: 'Independent Campaign Coordinator / Middleman',
                    desc: 'Receive requirements from clients and coordinate with creators.',
                    icon: Users,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = publisherType === item.type;
                  return (
                    <div
                      key={item.type}
                      onClick={() => setPublisherType(item.type)}
                      className={`cursor-pointer rounded-2xl border p-3.5 flex items-start gap-3 transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-bold text-slate-900">{item.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                      </div>
                      {isSelected && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {publisherType === 'BRAND' ? 'Official Brand Name *' : 'Agency / Practice Name *'}
              </label>
              <input
                type="text"
                placeholder={publisherType === 'BRAND' ? 'e.g. FreshRoot Organics' : 'e.g. Spark Media Group'}
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                &larr; Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-700 transition-colors"
              >
                {loading ? 'Sending Verification OTP...' : 'Sign Up & Verify Email'} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Email OTP Verification */}
        {step === 3 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Verification OTP
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-base font-bold tracking-[0.25em] text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-700 transition-colors"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Open Dashboard'} <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending}
                className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="font-semibold text-slate-500 hover:text-slate-700"
              >
                Change Email
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 text-center text-xs text-slate-500">
          Already registered as a publisher?{' '}
          <Link href="/publisher/login" className="font-bold text-indigo-600 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
