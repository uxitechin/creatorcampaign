'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';
import { BrandMark, UxitechAttribution } from '@promo/shared-ui';
import { Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function OwnerResetPasswordPage() {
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
      setError('New password must be at least 8 characters.');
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
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setDone(true);
      toast.success('Password updated. Redirecting to your Owner workspace...');
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch {
      setError('Could not update password. Request a fresh recovery link if expired.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center px-4 py-10">
      <div className="clay-panel w-full max-w-md p-7 sm:p-9 space-y-6">
        <div className="text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark size="lg" variant="full" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#1F1A17]">Set New Owner Password</h1>
          <p className="mt-1 text-xs text-[#665951]">
            Choose a strong password for your CREATORS CAMPAIGN Business Owner account.
          </p>
        </div>

        {done ? (
          <div className="rounded-2xl bg-[#E5F9F1] p-4 text-xs font-bold text-[#0A7D53] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Password saved! Taking you to Dashboard...</span>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4">
            {error ? (
              <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">
                {error}
              </div>
            ) : null}

            <div>
              <label htmlFor="new-pw" className="block text-xs font-bold text-[#433A34] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
                <input
                  id="new-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="clay-input w-full pl-10 pr-4 py-2.5 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label htmlFor="confirm-pw" className="block text-xs font-bold text-[#433A34] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
                <input
                  id="confirm-pw"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="clay-input w-full pl-10 pr-4 py-2.5 text-xs font-semibold"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Updating Password...' : 'Save New Password'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="space-y-2.5 text-center text-xs text-[#665951]">
          <div>
            <Link href="/owner/login" className="font-bold text-[#D94524] hover:underline">
              Back to Owner Sign In
            </Link>
          </div>
          <UxitechAttribution tone="cream" className="w-full" />
        </div>
      </div>
    </div>
  );
}
