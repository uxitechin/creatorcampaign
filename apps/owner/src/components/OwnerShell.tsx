'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';
import { BrandMark, UxitechAttribution } from '@promo/shared-ui';
import {
  LayoutDashboard,
  PlusCircle,
  Megaphone,
  Users,
  CheckCircle2,
  Award,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/campaigns/new', label: 'Create Campaign', icon: PlusCircle },
  { href: '/campaigns', label: 'My Campaigns', icon: Megaphone },
  { href: '/influencers/interested', label: 'Interested Influencers', icon: Users },
  { href: '/influencers/selected', label: 'Selected Influencers', icon: CheckCircle2 },
  { href: '/promotions/completed', label: 'Completed Promotions', icon: Award },
  { href: '/settings', label: 'Profile Settings', icon: Settings },
];

export interface OwnerShellIdentity {
  ownerId: string;
  userId: string;
  businessName: string;
  fullName: string;
  city: string;
  unreadNotifications: number;
}

export function OwnerShell({
  children,
  isConfigured,
  ownerIdentity,
}: {
  children: React.ReactNode;
  isConfigured: boolean;
  ownerIdentity: OwnerShellIdentity | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [extraUnread, setExtraUnread] = useState(0);
  const [cleared, setCleared] = useState(false);
  const pathnameRef = useRef(pathname);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const unreadCount = cleared ? 0 : (ownerIdentity?.unreadNotifications ?? 0) + extraUnread;

  useEffect(() => {
    if (!isConfigured || !ownerIdentity?.ownerId) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const scheduleRefresh = () => {
      if (pathnameRef.current === '/campaigns/new' || pathnameRef.current === '/settings') {
        return;
      }
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = setTimeout(() => {
        refreshTimerRef.current = null;
        router.refresh();
      }, 1000);
    };

    const channel = supabase
      .channel(`owner-live-${ownerIdentity.ownerId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'campaigns',
          filter: `owner_id=eq.${ownerIdentity.ownerId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'campaign_applications',
          filter: `owner_id=eq.${ownerIdentity.ownerId}`,
        },
        (payload) => {
          const applicant = (payload.new as { full_name?: string })?.full_name || 'A creator';
          toast.success(`New creator application from ${applicant}!`);
          setCleared(false);
          setExtraUnread((c) => c + 1);
          scheduleRefresh();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'campaign_applications',
          filter: `owner_id=eq.${ownerIdentity.ownerId}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      supabase.removeChannel(channel);
    };
  }, [isConfigured, ownerIdentity?.ownerId, router]);

  const isAuthPage =
    pathname === '/owner/login' ||
    pathname === '/owner/register' ||
    pathname === '/owner/onboarding' ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/reset-password';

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
      router.push('/owner/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const displayBusiness = ownerIdentity?.businessName || (isConfigured ? 'Business Owner' : 'Preview Brand');
  const displaySubtitle = ownerIdentity?.city
    ? `${ownerIdentity.fullName} · ${ownerIdentity.city}`
    : isConfigured
    ? 'Session Active'
    : 'UI Preview Mode';

  const isNavActive = (href: string) =>
    pathname === href ||
    (href !== '/dashboard' && href !== '/campaigns' && pathname.startsWith(href)) ||
    (href === '/campaigns' && pathname === '/campaigns');

  return (
    <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1440px] flex-col lg:flex-row gap-5 p-3 sm:p-6">
      {/* Mobile Header */}
      <div className="clay-card flex items-center justify-between px-4 py-3 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <BrandMark size="sm" variant="compact" />
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#1F1A17] truncate">CREATORS CAMPAIGN</div>
            <div className="text-[11px] font-bold text-[#D94524] truncate">Businesses Create. Creators Apply.</div>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {unreadCount > 0 ? (
            <Link
              href="/influencers/interested"
              onClick={async () => {
                setCleared(true);
                setExtraUnread(0);
                await fetch('/api/notifications/read', { method: 'POST' }).catch(() => null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFE6D9] px-2.5 py-1 text-[11px] font-extrabold text-[#C93B1B]"
            >
              <Bell className="h-3 w-3" /> {unreadCount}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? 'Close owner navigation' : 'Open owner navigation'}
            aria-expanded={mobileOpen}
            className="clay-btn-secondary p-2.5"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="clay-panel p-4 lg:hidden">
          <nav aria-label="Owner mobile navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#FFE6D9] text-[#C93B1B]'
                      : 'text-[#433A34] hover:bg-white/60'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" /> {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="mt-2 clay-btn-secondary flex items-center justify-center gap-2 px-3.5 py-3 text-xs font-bold"
            >
              <LogOut className="h-4 w-4" /> {signingOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </nav>
        </div>
      ) : null}

      {/* Desktop Claymorphism Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col justify-between clay-panel p-5">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-3 px-1">
            <BrandMark size="md" variant="compact" />
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-[#1F1A17]">
                CREATORS CAMPAIGN
              </span>
              <span className="block text-[11px] font-bold text-[#D94524]">
                Business Owner Portal
              </span>
            </div>
          </Link>

          {/* Owner Identity Card */}
          <div className="clay-inset p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE6D9] border border-[#FFCEB8] text-sm font-extrabold text-[#C93B1B]">
                {displayBusiness.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-[#1F1A17]">{displayBusiness}</div>
                <div className="truncate text-[11px] font-semibold text-[#665951]">{displaySubtitle}</div>
              </div>
            </div>
            {unreadCount > 0 ? (
              <Link
                href="/influencers/interested"
                title="New creator notifications"
                onClick={async () => {
                  setCleared(true);
                  setExtraUnread(0);
                  await fetch('/api/notifications/read', { method: 'POST' }).catch(() => null);
                }}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#FFE6D9] px-2 py-1 text-[10px] font-extrabold text-[#C93B1B]"
              >
                <Bell className="h-3 w-3" /> {unreadCount}
              </Link>
            ) : null}
          </div>

          <nav aria-label="Owner workspace navigation" className="space-y-1.5">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#847267]">
              Workspace
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#FFE6D9] text-[#C93B1B] shadow-[inset_2px_2px_5px_rgba(217,69,36,0.12)]'
                      : 'text-[#4E433C] hover:bg-white/65 hover:text-[#1F1A17]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D94524]' : 'text-[#847267]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E7D9CD] pt-4">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="clay-btn-secondary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" /> {signingOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col justify-between">
        <div>{children}</div>
        <footer className="mt-8 border-t border-[#E7D9CD] pt-5 pb-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] font-medium text-[#75665D]">
          <span className="inline-flex items-center gap-2">
            <BrandMark size="sm" variant="compact" className="h-5 w-5" />
            <span>© 2026 CREATORS CAMPAIGN · Owner Workspace</span>
          </span>
          <UxitechAttribution tone="cream" />
        </footer>
      </main>
    </div>
  );
}
