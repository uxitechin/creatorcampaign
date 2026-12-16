'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  FileText,
  User,
  Share2,
  Bell,
  Settings,
  Eye,
  LogOut,
  Sparkles,
} from 'lucide-react';

interface CreatorLayoutProps {
  children: React.ReactNode;
}

export default function CreatorLayout({ children }: CreatorLayoutProps) {
  const pathname = usePathname();
  const { currentUser, creatorProfile, savedCampaigns, notifications, logoutUser } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname.includes('/login') || pathname.includes('/register');
  if (isAuthPage) {
    return <>{children}</>;
  }

  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  const navigationItems = [
    { label: 'Dashboard', href: '/creator/dashboard', icon: LayoutDashboard },
    { label: 'Explore Campaigns', href: '/creator/explore', icon: Compass },
    { label: 'Saved Campaigns', href: '/creator/saved', icon: Bookmark, badge: mounted ? savedCampaigns.length : 0 },
    { label: 'My Applications', href: '/creator/applications', icon: FileText },
    { label: 'My Profile', href: '/creator/profile', icon: User },
    { label: 'Social Accounts', href: '/creator/social', icon: Share2 },
    { label: 'Notifications', href: '/creator/notifications', icon: Bell, badge: mounted ? unreadNotifs : 0 },
    { label: 'Settings', href: '/creator/settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row bg-slate-50">
      {/* Mobile Creator Navigation Bar */}
      <div className="lg:hidden border-b border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between overflow-x-auto gap-2 shrink-0">
        <div className="flex items-center gap-2 shrink-0 pr-2 border-r border-slate-100">
          <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
            {mounted && currentUser.role === 'CREATOR' ? currentUser.full_name.charAt(0) : 'K'}
          </div>
          <span suppressHydrationWarning className="text-xs font-bold text-slate-800 truncate max-w-[90px]">
            {mounted && currentUser.role === 'CREATOR' ? currentUser.full_name : 'Krishna Varma'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Desktop Professional Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 shrink-0 shadow-2xs">
        <div className="space-y-6">
          {/* Creator Mini Profile Card */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 via-slate-50 to-slate-100 p-3.5 border border-emerald-100 flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-emerald-200 bg-white shrink-0 shadow-2xs">
              {currentUser.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentUser.avatar_url} alt={currentUser.full_name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-bold text-emerald-700 text-xs">
                  {currentUser.full_name.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div suppressHydrationWarning className="text-xs font-bold text-slate-900 truncate">
                {mounted && currentUser.role === 'CREATOR' ? currentUser.full_name : 'Krishna Varma'}
              </div>
              <div className="text-[10px] font-semibold text-emerald-600 truncate">
                {creatorProfile.profile_completion_percentage}% Profile Complete
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Creator Workspace
            </div>
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-100 px-1 text-[10px] font-bold text-emerald-700">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Preview Profile as Brand & Sign Out */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <Link
            href="/creator/preview"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors w-full"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" /> Preview as Brand
          </Link>
          <button
            onClick={async () => {
              await logoutUser();
              window.location.href = '/creator/login';
            }}
            type="button"
            className="flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-3 py-2 transition-colors w-full"
          >
            <LogOut className="h-3.5 w-3.5" /> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
