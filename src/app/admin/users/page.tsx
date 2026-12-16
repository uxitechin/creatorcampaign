'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Users, Shield, CheckCircle2, Ban, Search, Filter } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminUsersPage() {
  const { allUsers, suspendUser, restoreUser } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const filtered = allUsers.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = u.full_name.toLowerCase().includes(q);
      const matchEmail = u.email.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-600">User Administration</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Platform Account Governance</h1>
          <p className="mt-1 text-xs text-slate-500">
            Centrally manage account permissions, view registration dates, and enforce account suspensions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search accounts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-semibold focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Roles ({allUsers.length})</option>
            <option value="CREATOR">Creators</option>
            <option value="PUBLISHER">Publishers</option>
            <option value="SUPER_ADMIN">Administrators</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400">
              <th className="pb-3 font-semibold">User & Email</th>
              <th className="pb-3 font-semibold">Role</th>
              <th className="pb-3 font-semibold">Location</th>
              <th className="pb-3 font-semibold">Registration Date</th>
              <th className="pb-3 font-semibold">Status</th>
              <th className="pb-3 font-semibold text-right">Account Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="py-3">
                  <div className="font-bold text-slate-900">{u.full_name}</div>
                  <div className="text-[11px] text-slate-400">{u.email}</div>
                </td>
                <td className="py-3">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      u.role === 'SUPER_ADMIN'
                        ? 'bg-purple-100 text-purple-900'
                        : u.role === 'PUBLISHER'
                        ? 'bg-indigo-100 text-indigo-900'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="py-3 text-slate-600">{u.city || 'Pan India'}</td>
                <td suppressHydrationWarning className="py-3 text-slate-600">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
                <td className="py-3">
                  {u.is_suspended ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                      <Ban className="h-3 w-3" /> Suspended
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="h-3 w-3" /> Active
                    </span>
                  )}
                </td>
                <td className="py-3 text-right">
                  {u.role !== 'SUPER_ADMIN' && (
                    u.is_suspended ? (
                      <button
                        type="button"
                        onClick={() => {
                          restoreUser(u.id);
                          toast.success(`Account for ${u.full_name} restored.`);
                        }}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          suspendUser(u.id, 'Terms of service compliance review');
                          toast.error(`Account for ${u.full_name} suspended.`);
                        }}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        Suspend
                      </button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
