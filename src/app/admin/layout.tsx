'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building2,
  Megaphone,
  FileCheck,
  AlertTriangle,
  TrendingUp,
  ClipboardList,
  Settings,
  LogOut,
  Sparkles,
  Shield,
  Bell,
  Lock,
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const { currentUser, campaigns, moderationReports, logoutUser } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname.includes('/login');
  if (isAuthPage) {
    return <>{children}</>;
  }

  const pendingCampaigns = campaigns.filter(
    (c) => c.status === 'PENDING_APPROVAL' || c.moderation_status === 'PENDING_REVIEW'
  ).length;
  const openReports = moderationReports.filter((r) => r.status === 'OPEN' || r.status === 'UNDER_REVIEW').length;

  const navigationItems = [
    { label: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Creators', href: '/admin/creators', icon: Users },
    { label: 'Publishers', href: '/admin/publishers', icon: Building2 },
    {
      label: 'Campaign Moderation',
      href: '/admin/campaigns',
      icon: Megaphone,
      badge: mounted ? pendingCampaigns : 0,
      badgeColor: 'bg-amber-100 text-amber-800',
    },
    { label: 'Applications Pipeline', href: '/admin/applications', icon: FileCheck },
    {
      label: 'Platform Moderation',
      href: '/admin/moderation',
      icon: AlertTriangle,
      badge: mounted ? openReports : 0,
      badgeColor: 'bg-rose-100 text-rose-800',
    },
    { label: 'Reports & Analytics', href: '/admin/reports', icon: TrendingUp },
    { label: 'Audit Trail', href: '/admin/audit-logs', icon: ClipboardList },
    { label: 'User Governance', href: '/admin/users', icon: ShieldCheck },
    { label: 'Platform Settings', href: '/admin/settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row bg-slate-50">
      {/* Mobile Super Admin Navigation Bar */}
      <div className="lg:hidden border-b border-purple-200 bg-white px-4 py-2.5 flex items-center justify-between overflow-x-auto gap-2 shrink-0">
        <div className="flex items-center gap-2 shrink-0 pr-2 border-r border-slate-100">
          <div className="h-7 w-7 rounded-lg bg-purple-700 text-white font-bold text-xs flex items-center justify-center">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="text-xs font-bold text-slate-800">Admin Panel</span>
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
                    ? 'bg-purple-100 text-purple-900 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-purple-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 ? (
                  <span className={`h-4 min-w-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Desktop Professional Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 shrink-0 shadow-2xs">
        <div className="space-y-6">
          {/* Super Admin Mini Profile Card */}
          <div className="rounded-2xl bg-gradient-to-br from-purple-500/10 via-slate-50 to-slate-100 p-3.5 border border-purple-100 flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-purple-200 bg-white shrink-0 shadow-2xs flex items-center justify-center">
              <Shield className="h-5 w-5 text-purple-700" />
            </div>
            <div className="min-w-0 flex-1">
              <div suppressHydrationWarning className="text-xs font-bold text-slate-900 truncate">
                {mounted && currentUser.role === 'SUPER_ADMIN' ? currentUser.full_name : 'Super Admin'}
              </div>
              <div className="text-[10px] font-semibold text-purple-600 truncate flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Super Admin Active
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Governance & Operations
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
                      ? 'bg-purple-50 text-purple-900 font-bold shadow-2xs border border-purple-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-purple-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="rounded-xl bg-purple-50 p-2.5 text-center border border-purple-100">
            <span className="text-[10px] font-bold text-purple-800 uppercase block">Governance Mode</span>
            <span className="text-[11px] text-purple-600 font-medium">All Actions Logged to Audit Trail</span>
          </div>

          <button
            onClick={async () => {
              await logoutUser();
              window.location.href = '/admin/login';
            }}
            type="button"
            className="flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-3 py-2 transition-colors w-full"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out Admin
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
