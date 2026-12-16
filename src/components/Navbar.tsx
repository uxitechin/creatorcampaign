'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  Sparkles,
  Bell,
  Compass,
  FileText,
  TrendingUp,
  Megaphone,
  PlusCircle,
  BarChart3,
  Shield,
  User,
  ExternalLink,
  ChevronRight,
  LogOut,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, currentUser, publisherProfile, notifications, markNotificationAsRead } = useApp();
  const [showNotifs, setShowNotifs] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Strictly identify which website portal the user is on
  const isCreatorPortal = pathname.startsWith('/creator') || pathname.startsWith('/campaigns') || pathname.startsWith('/creators');
  const isPublisherPortal = pathname.startsWith('/publisher') || pathname.startsWith('/brand') || pathname.startsWith('/agency');
  const isAdminPortal = pathname.startsWith('/admin');

  const unreadNotifs = notifications.filter((n) => !n.is_read);

  // Portal-specific configuration
  const portal = isCreatorPortal
    ? {
        portalName: 'Creator Portal',
        brandTag: 'For Content Creators',
        accentColor: 'text-emerald-600',
        badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        logoBg: 'bg-emerald-600',
        homeHref: '/creators',
        nav: [
          { label: 'Explore Campaigns', href: '/creator/explore', icon: Compass },
          { label: 'My Applications', href: '/creator/applications', icon: FileText },
          { label: 'Profile & Live Stats', href: '/creator/profile', icon: TrendingUp },
        ],
      }
    : isPublisherPortal
    ? {
        portalName: 'Brand & Agency Portal',
        brandTag: 'Campaign Management Workspace',
        accentColor: 'text-indigo-600',
        badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        logoBg: 'bg-indigo-600',
        homeHref: '/brand',
        nav: [
          { label: 'Dashboard', href: '/publisher/dashboard', icon: BarChart3 },
          { label: 'Post New Campaign', href: '/publisher/campaigns/new', icon: PlusCircle },
          { label: 'My Campaigns & Applicants', href: '/publisher/campaigns', icon: Megaphone },
          { label: 'Organization Settings', href: '/publisher/profile', icon: User },
        ],
      }
    : isAdminPortal
    ? {
        portalName: 'Admin Control Center',
        brandTag: 'Internal Governance',
        accentColor: 'text-purple-600',
        badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
        logoBg: 'bg-purple-600',
        homeHref: '/admin',
        nav: [
          { label: 'Overview', href: '/admin/dashboard', icon: BarChart3 },
          { label: 'Campaign Moderation', href: '/admin/campaigns', icon: Shield },
          { label: 'User Directory', href: '/admin/users', icon: User },
        ],
      }
    : {
        portalName: 'CreatorCollab Platform',
        brandTag: 'Connecting Creators & Brands',
        accentColor: 'text-slate-900',
        badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
        logoBg: 'bg-slate-900',
        homeHref: '/',
        nav: [
          { label: 'Creators', href: '/creators', icon: Sparkles },
          { label: 'Brands & Agencies', href: '/brand', icon: Megaphone },
          { label: 'Admin', href: '/admin', icon: Shield },
        ],
      };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo & Dedicated Portal Title */}
        <div className="flex items-center gap-8">
          <Link href={portal.homeHref} className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm ${portal.logoBg}`}>
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-slate-900">{portal.portalName}</span>
              <span className="text-[10px] font-semibold text-slate-400">{portal.brandTag}</span>
            </div>
          </Link>

          {/* Navigation for this particular portal */}
          <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-slate-200">
            {portal.nav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== portal.homeHref && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Notifications & Account */}
        <div className="flex items-center gap-4">
          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {mounted && unreadNotifs.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white ring-2 ring-white">
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                  <span className="text-xs font-bold text-slate-800">Notifications</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                    {unreadNotifs.length} new
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">No notifications yet.</div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => markNotificationAsRead(notif.id)}
                        className={`p-3 text-xs cursor-pointer hover:bg-slate-50 transition-colors ${
                          !notif.is_read ? 'bg-indigo-50/40 font-medium' : 'text-slate-600'
                        }`}
                      >
                        <div className="font-semibold text-slate-900">{notif.title}</div>
                        <p className="mt-1 text-slate-500 line-clamp-2">{notif.message}</p>
                        <span suppressHydrationWarning className="mt-1 block text-[10px] text-slate-400">
                          {new Date(notif.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Account Info */}
          {(() => {
            if (mounted && !isAuthenticated) {
              const loginHref = isAdminPortal
                ? '/admin/login'
                : isPublisherPortal
                ? '/publisher/login'
                : '/creator/login';
              return (
                <Link
                  href={loginHref}
                  className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors"
                >
                  Sign In
                </Link>
              );
            }

            const defaultAvatar = isCreatorPortal
              ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'
              : isPublisherPortal
              ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80'
              : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80';
            const avatarUrl = (mounted && currentUser.avatar_url) || defaultAvatar;
            const userName = mounted
              ? isPublisherPortal && publisherProfile.organization_name
                ? publisherProfile.organization_name
                : currentUser.full_name
              : 'Account';
            const roleBadge = mounted
              ? currentUser.role === 'SUPER_ADMIN'
                ? 'Administrator'
                : currentUser.role === 'PUBLISHER'
                ? `${publisherProfile.publisher_type || 'Brand'} Publisher`
                : 'Creator Account'
              : 'Loading...';

            return (
              <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
                <div className="h-9 w-9 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-800 leading-tight">{userName}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{roleBadge}</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </header>
  );
}
