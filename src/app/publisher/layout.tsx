'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  LayoutDashboard,
  Megaphone,
  PlusCircle,
  Users,
  CheckCircle2,
  BookmarkCheck,
  Send,
  Bell,
  Building2,
  Settings,
  LogOut,
  Sparkles,
} from 'lucide-react';

interface PublisherLayoutProps {
  children: React.ReactNode;
}

export default function PublisherLayout({ children }: PublisherLayoutProps) {
  const pathname = usePathname();
  const { publisherProfile, campaigns, applications, notifications, logoutUser } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname.includes('/login') || pathname.includes('/register');
  if (isAuthPage) {
    return <>{children}</>;
  }

  // Count publisher's pending applications
  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);
  const myApplications = applications.filter((app) => myCampaigns.some((c) => c.id === app.campaign_id));
  const pendingApps = myApplications.filter((a) => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW').length;
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  const navigationItems = [
    { label: 'Dashboard', href: '/publisher/dashboard', icon: LayoutDashboard },
    { label: 'My Campaigns', href: '/publisher/campaigns', icon: Megaphone, badge: mounted ? myCampaigns.length : 0 },
    { label: '+ Create Campaign', href: '/publisher/campaigns/new', icon: PlusCircle, highlight: true },
    { label: 'Applications', href: '/publisher/applications', icon: Users, badge: mounted ? pendingApps : 0 },
    { label: 'Shortlisted Creators', href: '/publisher/shortlisted', icon: BookmarkCheck },
    { label: 'Selected Creators', href: '/publisher/selected', icon: CheckCircle2 },
    { label: 'Invitations', href: '/publisher/invitations', icon: Send },
    { label: 'Notifications', href: '/publisher/notifications', icon: Bell, badge: mounted ? unreadNotifs : 0 },
    { label: 'Organization Profile', href: '/publisher/profile', icon: Building2 },
    { label: 'Settings', href: '/publisher/settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Desktop Professional Sidebar (Req §14) */}
      <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-slate-200 bg-white p-4 shrink-0 shadow-2xs">
        <div className="space-y-6">
          {/* Organization Mini Card */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500/10 via-slate-50 to-slate-100 p-3.5 border border-indigo-100 flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-indigo-200 bg-white shrink-0 shadow-2xs flex items-center justify-center text-indigo-700 font-extrabold text-xs">
              {publisherProfile.organization_name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">
                {publisherProfile.organization_name}
              </div>
              <div className="text-[10px] font-semibold text-indigo-600 truncate uppercase tracking-wider">
                {publisherProfile.publisher_type}
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Publisher Workspace
            </div>
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/publisher/dashboard' && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    item.highlight
                      ? 'bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-xs my-2'
                      : isActive
                      ? 'bg-indigo-50 text-indigo-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${item.highlight ? 'text-white' : isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span
                      className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                        item.highlight ? 'bg-white text-indigo-700' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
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
          <button
            onClick={async () => {
              await logoutUser();
              window.location.href = '/publisher/login';
            }}
            type="button"
            className="flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-3 py-2 transition-colors w-full"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
