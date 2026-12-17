'use client';

import React, { Suspense, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminLoginSchema } from '@promo/validations';
import { createBrowserSupabaseClient, isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal, UxitechAttribution } from '@promo/shared-ui';
import { ShieldCheck, Lock, Mail, ArrowRight, Eye, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type AdminLoginValues = z.infer<typeof adminLoginSchema>;

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

function AdminLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const authErrorParam = searchParams.get('error');

  const [noticeOpen, setNoticeOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    authErrorParam === 'unauthorized'
      ? 'This account is not authorized as an active Platform Administrator.'
      : null
  );
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySending, setRecoverySending] = useState(false);
  const supabaseConnected = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleAdminFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || loading) return;
    void handleSubmit(onSubmit)(e);
  };

  const onSubmit = async (values: AdminLoginValues) => {
    if (submitLockRef.current || loading) return;

    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info('Admin authentication requires connected Supabase credentials.');
      return;
    }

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
        const msg = payload.error || 'Invalid administrator credentials.';
        setServerError(msg);
        toast.error(msg);
        return;
      }

      toast.success('Admin session verified.');
      router.push(nextPath);
      router.refresh();
    } catch {
      setServerError('Network error while authenticating.');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) {
      toast.error('Enter your administrator email.');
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
        toast.success('If an administrator account matches, a recovery link has been emailed.');
        setForgotOpen(false);
      }
    } finally {
      setRecoverySending(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-12">
      <div className="neu-surface w-full max-w-md p-8 space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-[6px_6px_14px_rgba(79,70,229,0.3),-4px_-4px_10px_#ffffff]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Admin Portal Sign In</h1>
          <p className="mt-1 text-xs font-medium text-slate-600">
            CREATORS CAMPAIGN · Restricted governance access for verified administrators only.
          </p>
        </div>

        {serverError ? (
          <div role="alert" className="rounded-xl bg-rose-500/15 p-3 text-xs font-bold text-rose-800">
            {serverError}
          </div>
        ) : null}

        {forgotOpen ? (
          <form onSubmit={handleRecovery} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Administrator Email for Password Reset
              </label>
              <input
                type="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="admin@creatorscampaign.com"
                className="neu-inset w-full px-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={recoverySending}
              className="neu-btn-primary w-full py-3 text-xs disabled:opacity-60"
            >
              {recoverySending ? 'Sending Recovery Link...' : 'Send Recovery Link'}
            </button>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="neu-btn-flat w-full py-2.5 text-xs"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminFormSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Administrator Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="admin@creatorscampaign.com"
                  className="neu-inset w-full pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
              {errors.email ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.email.message}</p> : null}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-[11px] font-bold text-indigo-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  {...register('password')}
                  placeholder="••••••••••••"
                  className="neu-inset w-full pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
              {errors.password ? <p className="mt-1 text-[11px] font-bold text-rose-700">{errors.password.message}</p> : null}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="neu-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying Session...
                </>
              ) : (
                <>
                  Authenticate Admin Session <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {!supabaseConnected ? (
          <div className="border-t border-slate-300/60 pt-4">
            <Link
              href="/dashboard"
              className="neu-btn-flat flex w-full items-center justify-center gap-2 py-2.5 text-xs text-indigo-700"
            >
              <Eye className="h-3.5 w-3.5" /> Inspect Admin Dashboard (UI Preview)
            </Link>
          </div>
        ) : null}

        <div className="border-t border-slate-300/60 pt-4 text-center">
          <UxitechAttribution tone="slate" className="w-full" />
        </div>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel="Admin Sign In"
        variant="neu"
      />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs text-slate-600">Loading login...</div>}>
      <AdminLoginInner />
    </Suspense>
  );
}
