'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  ClipboardList,
  Search,
  Filter,
  Shield,
  Clock,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { AuditLog } from '@/types';

export default function AdminAuditLogsPage() {
  const { auditLogs } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const filtered = auditLogs.filter((log) => {
    if (entityFilter !== 'ALL' && log.entity_type !== entityFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchAction = log.action.toLowerCase().includes(q);
      const matchActor = log.actor_name.toLowerCase().includes(q);
      const matchReason = (log.reason || '').toLowerCase().includes(q);
      if (!matchAction && !matchActor && !matchReason) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <ClipboardList className="h-3.5 w-3.5 text-purple-300" /> Tamper-Evident Governance Trail
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">System Audit & Compliance Log</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Immutable tracking of administrative interventions, user registrations, campaign approvals, and status transitions.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-right">
          <span className="text-[10px] text-purple-200 uppercase font-semibold block">Total Events Logged</span>
          <span className="text-xl font-extrabold text-white">{auditLogs.length} Events</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search action, actor, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {['ALL', 'CAMPAIGN', 'USER', 'APPLICATION', 'SETTINGS', 'MODERATION'].map((ent) => (
            <button
              key={ent}
              onClick={() => setEntityFilter(ent)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                entityFilter === ent
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {ent === 'ALL' ? 'All Entities' : ent}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Timestamp</th>
                <th className="py-3.5 px-4 font-semibold">Actor & Role</th>
                <th className="py-3.5 px-4 font-semibold">Action & Target Entity</th>
                <th className="py-3.5 px-4 font-semibold">Value Transition</th>
                <th className="py-3.5 px-4 font-semibold">Administrative Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td suppressHydrationWarning className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-bold text-slate-900">{log.actor_name}</div>
                    <span className="rounded bg-purple-50 px-1.5 py-0.5 text-[9px] font-bold text-purple-700">
                      {log.actor_role}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{log.action}</div>
                    <span className="text-[10px] text-slate-400">
                      {log.entity_type} &bull; {log.entity_id}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400">{log.previous_value || 'None'}</span>
                      <ArrowRight className="h-3 w-3 text-slate-300" />
                      <span className="font-bold text-purple-800">{log.new_value || 'Done'}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 max-w-[240px] text-slate-600">
                    {log.reason || 'Standard system action'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
