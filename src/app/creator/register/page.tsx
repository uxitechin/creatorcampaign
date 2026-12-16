'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { Sparkles, ArrowRight, Lock, Mail, User, KeyRound, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export default function CreatorRegisterPage() {
  const router = useRouter();
  const { registerCreator, verifySignupOtp, resendSignupOtp, loginWithGoogle } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      toast.error('Please enter all required fields.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const res = await registerCreator(fullName, email, password);
    setLoading(false);

    if (!res.success) {
      toast.error(res.message || 'Registration failed.');
      return;
    }

    if (res.needsConfirmation) {
      toast.success(res.message || 'Verification OTP sent to your email.');
      setAwaitingOtp(true);
      return;
    }

    toast.success('Account created! Welcome to your Creator Dashboard.');
    router.push('/creator/dashboard');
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

    toast.success('Email verified! Your Creator account is active.');
    router.push('/creator/dashboard');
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
    const res = await loginWithGoogle('CREATOR', '/creator/dashboard');
    if (!res.success) {
      setLoading(false);
      toast.error(res.message || 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-200 mb-3">
            {awaitingOtp ? <KeyRound className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {awaitingOtp ? 'Verify Your Email' : 'Create Creator Account'}
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            {awaitingOtp
              ? `We sent a verification code to ${email}. Enter the code below (or click the link in your email) to activate your account.`
              : 'Sign up in seconds. You can start exploring campaigns immediately without compulsory onboarding forms!'}
          </p>
        </div>

        {awaitingOtp ? (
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
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-base font-bold tracking-[0.25em] text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-700 transition-colors"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Open Dashboard'} <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending}
                className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 hover:underline disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => setAwaitingOtp(false)}
                className="font-semibold text-slate-500 hover:text-slate-700"
              >
                Change Email
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Google One-Click Auth */}
            <button
              onClick={handleGoogleAuth}
              disabled={loading}
              type="button"
              className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-2.5 px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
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

            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Or register with email
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. Krishna Varma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="you@creator.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-700 transition-colors"
                >
                  {loading ? 'Sending Verification OTP...' : 'Sign Up & Verify Email'} <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        )}

        <div className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link href="/creator/login" className="font-bold text-emerald-600 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
