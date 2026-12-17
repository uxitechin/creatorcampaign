'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';
import { BrandMark, UxitechAttribution } from '@promo/shared-ui';
import {
  LayoutDashboard,
  Building2,
  Megaphone,
  CheckSquare,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/owners', label: 'Business Owners', icon: Building2 },
  { href: '/campaigns', label: 'Campaign Management', icon: Megaphone },
  { href: '/approvals', label: 'Campaign Approvals', icon: CheckSquare, hasPendingBadge: true },
  { href: '/applications', label: 'Influencer Applications', icon: FileText },
  { href: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Platform Settings', icon: Settings },
];

export function AdminShell({
  children,
  isConfigured,
  adminName,
  adminEmail,
  pendingApprovalsCount,
}: {
  children: React.ReactNode;
  isConfigured: boolean;
  adminName: string | null;
  adminEmail: string | null;
  pendingApprovalsCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isConfigured || !adminEmail) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = setTimeout(() => {
        refreshTimerRef.current = null;
        router.refresh();
      }, 1000);
    };

    const channel = supabase
      .channel('admin-governance-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          toast.info('New campaign submitted for Admin review.');
        }
        scheduleRefresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_applications' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'publisher_profiles' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_categories' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      supabase.removeChannel(channel);
    };
  }, [isConfigured, adminEmail, router]);

  const isAuthPage =
    pathname === '/admin/login' || pathname === '/login' || pathname === '/reset-password';
  if (isAuthPage) {
    return <main className="min-h-[calc(100vh-2.5rem)]">{children}</main>;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      router.push('/admin/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1440px] flex-col lg:flex-row gap-6 p-4 sm:p-6">
      {/* Mobile Header */}
      <div className="neu-card flex items-center justify-between px-4 py-3 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <BrandMark size="sm" variant="compact" />
          <div>
            <div className="text-sm font-extrabold text-slate-900">CREATORS CAMPAIGN Admin</div>
            <div className="text-[10px] font-bold text-indigo-700">Platform Governance</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle admin navigation"
          className="neu-btn-flat p-2"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="neu-surface p-4 lg:hidden">
          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                    active ? 'neu-inset text-indigo-700' : 'text-slate-700 hover:bg-white/40'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" /> {item.label}
                  </span>
                  {item.hasPendingBadge && pendingApprovalsCount > 0 ? (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {pendingApprovalsCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="mt-2 neu-btn-flat flex items-center gap-2 px-3.5 py-2.5 text-xs"
            >
              <LogOut className="h-4 w-4" /> {signingOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </nav>
        </div>
      ) : null}

      {/* Desktop Neumorphic Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col justify-between neu-surface p-5">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-3 px-1">
            <BrandMark size="md" variant="compact" />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                CREATORS CAMPAIGN
              </span>
              <span className="block text-[11px] font-bold text-indigo-700">
                Admin Governance
              </span>
            </div>
          </Link>

          <div className="neu-inset p-3.5 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-700 font-extrabold text-xs">
              SA
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-slate-900">
                {adminName || (isConfigured ? 'Platform Admin' : 'Admin Preview')}
              </div>
              <div className="truncate text-[10px] font-semibold text-slate-600">
                {adminEmail || (isConfigured ? 'Verified Role: ADMIN' : 'Read-Only UI Preview')}
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Operations
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                    active
                      ? 'neu-inset text-indigo-700'
                      : 'text-slate-700 hover:bg-white/45 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-indigo-700' : 'text-slate-500'}`} />
                    {item.label}
                  </span>
                  {item.hasPendingBadge && pendingApprovalsCount > 0 ? (
                    <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {pendingApprovalsCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-300/60 pt-4">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="neu-btn-flat flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" /> {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col justify-between">
        <div>{children}</div>
        <footer className="mt-8 border-t border-slate-300/60 pt-5 pb-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-2">
            <BrandMark size="sm" variant="compact" className="h-5 w-5" />
            <span>© 2026 CREATORS CAMPAIGN · Platform Governance</span>
          </span>
          <UxitechAttribution tone="slate" />
        </footer>
      </main>
    </div>
  );
}
