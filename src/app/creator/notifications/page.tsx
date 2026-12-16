'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { Bell, CheckCheck, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function CreatorNotificationsPage() {
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const filtered = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.is_read;
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Activity Center</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Notifications</h1>
          <p className="mt-1 text-xs text-slate-500">
            Real-time updates regarding application status changes, shortlisting, and campaign alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              markAllNotificationsAsRead();
              toast.success('All notifications marked as read.');
            }}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            <CheckCheck className="h-4 w-4 text-emerald-600" /> Mark All as Read
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 text-xs font-semibold">
        <button
          onClick={() => setFilter('ALL')}
          className={`rounded-xl px-4 py-2 transition-all ${
            filter === 'ALL'
              ? 'bg-slate-900 text-white font-bold'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('UNREAD')}
          className={`rounded-xl px-4 py-2 transition-all ${
            filter === 'UNREAD'
              ? 'bg-slate-900 text-white font-bold'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Unread ({notifications.filter((n) => !n.is_read).length})
        </button>
      </div>

      {/* Notifications List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="mx-auto h-8 w-8 text-slate-300 mb-2" />
            <p className="text-xs text-slate-500">No notifications to display.</p>
          </div>
        ) : (
          filtered.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markNotificationAsRead(notif.id)}
              className={`p-4 transition-colors flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50 ${
                !notif.is_read ? 'bg-emerald-50/40' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`h-2 w-2 rounded-full mt-2 shrink-0 ${
                    !notif.is_read ? 'bg-emerald-500' : 'bg-transparent'
                  }`}
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{notif.title}</h4>
                  <p className="text-xs text-slate-600 mt-0.5">{notif.message}</p>
                  <span className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(notif.created_at).toLocaleDateString()} at{' '}
                    {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {notif.link_url && (
                <Link
                  href={notif.link_url}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  View
                </Link>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
