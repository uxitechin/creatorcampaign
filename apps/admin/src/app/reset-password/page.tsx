'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';
import { UxitechAttribution } from '@promo/shared-ui';
import { ShieldCheck, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Administrator password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError('Authentication backend is unavailable.');
      return;
    }

    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
        return;
      }
      setDone(true);
      toast.success('Admin password updated.');
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch {
      setError('Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-12">
      <div className="neu-surface w-full max-w-md p-8 space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-[6px_6px_14px_rgba(79,70,229,0.3),-4px_-4px_10px_#ffffff]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Set Admin Password</h1>
          <p className="mt-1 text-xs font-medium text-slate-600">
            Configure your secure CREATORS CAMPAIGN administrator credentials.
          </p>
        </div>

        {done ? (
          <div className="rounded-xl bg-emerald-500/15 p-4 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Password updated! Redirecting to dashboard...
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4">
            {error ? (
              <div role="alert" className="rounded-xl bg-rose-500/15 p-3 text-xs font-bold text-rose-800">
                {error}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="neu-inset w-full pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="neu-inset w-full pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="neu-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs disabled:opacity-60"
            >
              {saving ? 'Saving Password...' : 'Save Admin Password'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="space-y-2.5 text-center text-xs text-slate-600">
          <div>
            <Link href="/admin/login" className="font-bold text-indigo-700 hover:underline">
              Back to Admin Sign In
            </Link>
          </div>
          <UxitechAttribution tone="slate" className="w-full" />
        </div>
      </div>
    </div>
  );
}
