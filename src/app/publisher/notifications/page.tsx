'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Bell,
  CheckCircle2,
  Mail,
  ArrowRight,
  Sparkles,
  Users,
  Megaphone,
  Check,
  Clock,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

export default function PublisherNotificationsPage() {
  const {
    currentUser,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
  } = useApp();

  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Filter notifications for publisher or general platform
  const publisherNotifs = notifications.filter(
    (n) => n.user_id === currentUser.id || n.user_id === 'user-publisher-1' || !n.user_id
  );

  const filtered = publisherNotifs.filter((n) => {
    if (filter === 'UNREAD') return !n.is_read;
    return true;
  });

  const unreadCount = publisherNotifs.filter((n) => !n.is_read).length;

  const handleMarkAll = () => {
    markAllNotificationsAsRead();
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Bell className="h-3.5 w-3.5 text-indigo-300" /> Activity Alerts
            </span>
            {mounted && unreadCount > 0 && (
              <span className="rounded-full bg-rose-500/80 px-2 py-0.5 text-[10px] font-bold text-white">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Publisher Notifications</h1>
          <p className="mt-1 text-xs text-indigo-200">
            Real-time alerts for incoming campaign applications, creator deal acceptances, and coordination deadlines.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/20 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition-colors shrink-0"
          >
            <Check className="h-4 w-4" /> Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Alerts ({mounted ? publisherNotifs.length : 0})
          </button>
          <button
            type="button"
            onClick={() => setFilter('UNREAD')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === 'UNREAD'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Unread Only ({mounted ? unreadCount : 0})
          </button>
        </div>
      </div>

      {/* Notification Stream */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bell className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            {filter === 'UNREAD' ? 'You have no unread notifications' : 'No notifications yet'}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            When creators apply to your campaigns or accept invitations, notifications will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markNotificationAsRead(notif.id)}
              className={`rounded-2xl border p-5 transition-all flex items-start justify-between gap-4 cursor-pointer ${
                !notif.is_read
                  ? 'border-indigo-200 bg-indigo-50/40 shadow-xs hover:border-indigo-300'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    !notif.is_read ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{notif.title}</h3>
                    {!notif.is_read && (
                      <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                  <span suppressHydrationWarning className="mt-2 block text-[10px] text-slate-400 font-medium">
                    {mounted ? new Date(notif.created_at).toLocaleDateString() : ''}
                  </span>
                </div>
              </div>

              {notif.link_url && (
                <Link
                  href={notif.link_url}
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition-colors shrink-0"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
