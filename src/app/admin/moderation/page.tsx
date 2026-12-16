'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Filter,
  Search,
  Save,
  ShieldAlert,
  ArrowRight,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import { ModerationReport } from '@/types';

export default function AdminModerationPage() {
  const { moderationReports, resolveModerationReport, suspendUser } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedReport, setSelectedReport] = useState<ModerationReport | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const filtered = moderationReports.filter((rep) => {
    if (statusFilter === 'OPEN' && rep.status !== 'OPEN' && rep.status !== 'UNDER_REVIEW') return false;
    if (statusFilter === 'RESOLVED' && rep.status !== 'RESOLVED') return false;
    if (statusFilter === 'DISMISSED' && rep.status !== 'DISMISSED') return false;
    return true;
  });

  const handleResolve = (status: 'RESOLVED' | 'DISMISSED') => {
    if (!selectedReport) return;
    resolveModerationReport(selectedReport.id, status, resolutionNotes);
    toast.success(`Moderation report marked as ${status}.`);
    setSelectedReport(null);
    setResolutionNotes('');
  };

  const handleSuspendFromReport = () => {
    if (!selectedReport) return;
    suspendUser(selectedReport.entity_id, `Moderation enforcement: ${selectedReport.reason}`);
    resolveModerationReport(selectedReport.id, 'RESOLVED', `Suspended target entity: ${selectedReport.entity_title}`);
    toast.error(`Target entity suspended and case resolved.`);
    setSelectedReport(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 border border-rose-400/30 px-3 py-1 text-xs font-semibold text-rose-200">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-300" /> Platform Trust & Safety
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Platform Safety & Moderation</h1>
          <p className="mt-1 text-xs text-rose-200 max-w-2xl leading-relaxed">
            Review reported campaigns, investigate creator anomalies, resolve user complaints, and maintain a trusted ecosystem.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-right">
          <span className="text-[10px] text-rose-200 uppercase font-semibold block">Active Queue</span>
          <span className="text-xl font-extrabold text-white">
            {(() => {
              const count = moderationReports.filter((r) => r.status === 'OPEN' || r.status === 'UNDER_REVIEW').length;
              return count === 1 ? '1 Open Case' : `${count} Open Cases`;
            })()}
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {['ALL', 'OPEN', 'RESOLVED', 'DISMISSED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === st
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {st === 'ALL'
              ? `All Reports (${moderationReports.length})`
              : st === 'OPEN'
              ? 'Open / Under Review'
              : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Reports Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Reported Target</th>
                <th className="py-3.5 px-4 font-semibold">Category & Reason</th>
                <th className="py-3.5 px-4 font-semibold">Filed By</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Date Logged</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((rep) => (
                <tr key={rep.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 max-w-[200px]">
                    <div className="font-bold text-slate-900 truncate">{rep.entity_title}</div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">
                      Type: {rep.entity_type}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 max-w-[240px]">
                    <div className="font-semibold text-slate-900">{rep.reason}</div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{rep.details}</p>
                  </td>

                  <td className="py-3.5 px-4 text-slate-700 font-medium">
                    {rep.reporter_name}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        rep.status === 'RESOLVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : rep.status === 'DISMISSED'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </td>

                  <td suppressHydrationWarning className="py-3.5 px-4 text-slate-500">
                    {new Date(rep.created_at).toLocaleDateString()}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReport(rep);
                        setResolutionNotes(rep.admin_notes || '');
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Inspect Case
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Case Review Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full uppercase">
                  Case ID: {selectedReport.id} &bull; {selectedReport.entity_type}
                </span>
                <h3 className="font-extrabold text-slate-900 text-base mt-1">
                  {selectedReport.reason}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1 text-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Reported Target</span>
              <span className="font-bold text-slate-900 block">{selectedReport.entity_title}</span>
              <p className="text-slate-600 leading-relaxed mt-2">{selectedReport.details}</p>
              <div className="text-[10px] text-slate-400 pt-2 border-t border-slate-200/60">
                Reporter: <strong>{selectedReport.reporter_name}</strong>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Resolution Findings & Audit Notes
              </label>
              <textarea
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={3}
                placeholder="Record decision findings, verification evidence, or warnings issued..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-rose-600 focus:outline-none"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={handleSuspendFromReport}
                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                Suspend Target Entity
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResolve('DISMISSED')}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Dismiss Case
                </button>
                <button
                  type="button"
                  onClick={() => handleResolve('RESOLVED')}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-sm"
                >
                  Mark as Resolved
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
