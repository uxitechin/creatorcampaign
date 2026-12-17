'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Campaign, CampaignStatus } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import {
  formatBudgetModeLabel,
  formatBudgetSummary,
  formatPromotionLabel,
  formatShortDate,
} from '@promo/shared-ui';
import { Eye, Search, X } from 'lucide-react';
import { toast } from 'sonner';

export function AdminCampaignsClient({ initialCampaigns }: { initialCampaigns: Campaign[] }) {
  const router = useRouter();
  const [statusOverrides, setStatusOverrides] = useState<Record<string, CampaignStatus>>({});
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CampaignStatus>('ALL');
  const [selected, setSelected] = useState<Campaign | null>(null);
  const [busy, setBusy] = useState(false);
  const supabaseConnected = isSupabaseConfigured();

  const campaigns = useMemo(
    () =>
      initialCampaigns.map((item) => ({
        ...item,
        status: statusOverrides[item.id] ?? item.status,
      })),
    [initialCampaigns, statusOverrides]
  );

  const filtered = campaigns.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.businessName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusUpdate = async (camp: Campaign, nextStatus: 'PUBLISHED' | 'CLOSED' | 'COMPLETED') => {
    if (!supabaseConnected) {
      toast.info('Status changes require live Supabase backend.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${camp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update campaign.');
        return;
      }
      toast.success(`Campaign status updated to ${nextStatus}.`);
      setStatusOverrides((prev) => ({ ...prev, [camp.id]: nextStatus }));
      setSelected((prev) => (prev ? { ...prev, status: nextStatus } : null));
      router.refresh();
    } catch {
      toast.error('Network error while updating campaign.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Campaign Management</h1>
          <p className="mt-1 text-xs font-medium text-slate-600">
            Inspect all campaigns across every business owner and lifecycle status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or brand..."
              className="neu-inset pl-10 pr-4 py-2 text-xs font-semibold text-slate-900 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CampaignStatus)}
            className="neu-inset px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="PUBLISHED">Published</option>
            <option value="REJECTED">Rejected</option>
            <option value="CLOSED">Closed</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="neu-surface p-10 text-center text-xs font-semibold text-slate-600">
          No campaigns match the active search or status filter.
        </div>
      ) : (
        <div className="neu-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300/70 text-slate-600">
                  <th className="py-3.5 px-4 font-extrabold">Campaign</th>
                  <th className="py-3.5 px-4 font-extrabold">Owner / Brand</th>
                  <th className="py-3.5 px-4 font-extrabold">Platform &amp; Type</th>
                  <th className="py-3.5 px-4 font-extrabold">Budget</th>
                  <th className="py-3.5 px-4 font-extrabold">Deadline</th>
                  <th className="py-3.5 px-4 font-extrabold">Status</th>
                  <th className="py-3.5 px-4 font-extrabold text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/50">
                {filtered.map((camp) => (
                  <tr key={camp.id} className="hover:bg-white/35">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{camp.title}</div>
                      <div className="text-[11px] text-slate-600">{camp.category} · {camp.location}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">{camp.businessName}</td>
                    <td className="py-3.5 px-4 font-semibold text-indigo-700">
                      {camp.platform} · {formatPromotionLabel(camp.promotionType, camp.customPromotionType)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                      {formatBudgetSummary(camp)} ({formatBudgetModeLabel(camp.budgetMode)})
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{formatShortDate(camp.applicationDeadline)}</td>
                    <td className="py-3.5 px-4">
                      <span className="rounded-full bg-slate-900/10 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-800">
                        {camp.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button type="button" onClick={() => setSelected(camp)} className="neu-btn-flat inline-flex items-center gap-1 px-3 py-1.5 text-[11px]">
                        <Eye className="h-3.5 w-3.5" /> Brief
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="neu-surface w-full max-w-xl p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{selected.title}</h2>
                <p className="text-xs text-slate-600">{selected.businessName} · {selected.status}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close brief">
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            <p className="neu-inset p-4 text-xs leading-relaxed text-slate-700">{selected.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="neu-card p-3">
                <span className="text-[10px] text-slate-500 block">Budget</span>
                <strong className="text-emerald-700">
                  {formatBudgetSummary(selected)} ({formatBudgetModeLabel(selected.budgetMode)})
                </strong>
              </div>
              <div className="neu-card p-3">
                <span className="text-[10px] text-slate-500 block">Slots</span>
                <strong>{selected.filledSlots}/{selected.requiredInfluencerCount} filled</strong>
              </div>
            </div>
            {supabaseConnected ? (
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-300/60">
                {selected.status !== 'PUBLISHED' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusUpdate(selected, 'PUBLISHED')}
                    className="neu-btn-primary px-4 py-2 text-xs disabled:opacity-50"
                  >
                    Publish
                  </button>
                ) : null}
                {selected.status === 'PUBLISHED' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusUpdate(selected, 'CLOSED')}
                    className="neu-btn-flat px-4 py-2 text-xs disabled:opacity-50"
                  >
                    Close Applications
                  </button>
                ) : null}
                {selected.status !== 'COMPLETED' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusUpdate(selected, 'COMPLETED')}
                    className="neu-btn-flat px-4 py-2 text-xs text-emerald-700 disabled:opacity-50"
                  >
                    Mark Completed
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
