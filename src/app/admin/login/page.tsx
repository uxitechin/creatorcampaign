'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginUser, logAuditEvent } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter administrator credentials.');
      return;
    }

    setIsLoading(true);
    const res = await loginUser(email, password, 'SUPER_ADMIN');
    setIsLoading(false);

    if (res.success) {
      await logAuditEvent('ADMIN_LOGIN', 'USER', email, null, 'AUTHENTICATED', 'Successful administrative portal sign-in');
      toast.success('Super Admin session authenticated successfully!');
      router.push('/admin/dashboard');
    } else {
      toast.error(res.message || 'Invalid administrator credentials.');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        {/* Header Badge & Title */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-700 text-white shadow-lg shadow-purple-600/30">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-900">
            <KeyRound className="h-3 w-3" /> Secure Administrative Gate
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Super Admin Control Center
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Central governance, platform moderation, and operational control.
          </p>
        </div>

        {/* Security Warning Notice */}
        <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-4 text-xs text-purple-900 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-purple-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            Restricted access. Normal creators and campaign publishers cannot access this portal. All login events and administrative interventions are recorded in the audit log.
          </p>
        </div>

        {/* Login Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-xs text-slate-900 focus:border-purple-600 focus:outline-none"
                  placeholder="admin@creatorcollab.in"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Security Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-10 py-2.5 text-xs text-slate-900 focus:border-purple-600 focus:outline-none"
                  placeholder="••••••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl bg-purple-700 py-3 text-xs font-bold text-white shadow-md shadow-purple-700/30 hover:bg-purple-600 transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Verifying Credentials...' : 'Authenticate Super Admin Session'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
