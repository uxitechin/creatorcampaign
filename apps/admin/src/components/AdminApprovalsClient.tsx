'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Campaign } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import {
  BrandMark,
  DisconnectedNoticeModal,
  formatBudgetModeLabel,
  formatBudgetSummary,
  formatPromotionLabel,
  formatShortDate,
} from '@promo/shared-ui';
import { CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export function AdminApprovalsClient({ initialCampaigns }: { initialCampaigns: Campaign[] }) {
  const router = useRouter();
  const [statusOverrides, setStatusOverrides] = useState<Record<string, Campaign['status']>>({});
  const [noticeAction, setNoticeAction] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Campaign | null>(null);
  const [reason, setReason] = useState('Please clarify creator deliverables and payout schedule.');
  const [busyId, setBusyId] = useState<string | null>(null);
  const supabaseConnected = isSupabaseConfigured();

  const campaigns = useMemo(
    () =>
      initialCampaigns.map((item) => ({
        ...item,
        status: statusOverrides[item.id] ?? item.status,
      })),
    [initialCampaigns, statusOverrides]
  );

  const pending = campaigns.filter((c) => c.status === 'PENDING_APPROVAL');

  const handleModerate = async (
    camp: Campaign,
    status: 'PUBLISHED' | 'REJECTED',
    rejectionReason?: string
  ) => {
    const label = status === 'PUBLISHED' ? `Approve "${camp.title}"` : `Reject "${camp.title}"`;
    if (!supabaseConnected) {
      setNoticeAction(label);
      toast.info('Moderation actions require live Supabase backend.');
      return;
    }

    setBusyId(camp.id);
    try {
      const res = await fetch(`/api/admin/campaigns/${camp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, rejectionReason }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update campaign moderation.');
        return;
      }
      toast.success(
        status === 'PUBLISHED'
          ? `Approved & published "${camp.title}" to the public marketplace.`
          : `Rejected "${camp.title}" and notified owner.`
      );
      setStatusOverrides((prev) => ({ ...prev, [camp.id]: status }));
      router.refresh();
    } catch {
      toast.error('Network error while moderating campaign.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Campaign Approvals</h1>
        <p className="mt-1 text-xs font-medium text-slate-600">
          Review newly submitted campaigns before they publish to the public influencer marketplace.
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="neu-surface p-12 text-center text-xs font-semibold text-slate-600 space-y-3">
          <div className="flex justify-center">
            <BrandMark size="md" variant="full" />
          </div>
          <p>No campaigns waiting for approval right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map((camp) => (
            <div key={camp.id} className="neu-surface p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-800">
                    PENDING APPROVAL · {camp.category}
                  </span>
                  <h2 className="mt-2.5 text-xl font-extrabold text-slate-900">{camp.title}</h2>
                  <p className="text-xs font-bold text-slate-600">
                    {camp.businessName} · {camp.platform} · {formatPromotionLabel(camp.promotionType, camp.customPromotionType)} · {camp.location}
                  </p>
                </div>

                <div className="neu-inset px-4 py-3 text-right shrink-0">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {formatBudgetModeLabel(camp.budgetMode)}
                  </span>
                  <strong className="text-lg font-extrabold text-emerald-700">
                    {formatBudgetSummary(camp)}
                  </strong>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-700">{camp.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/60 pt-4 text-xs">
                <div className="text-slate-600 font-semibold">
                  Slots: {camp.requiredInfluencerCount} · Start {formatShortDate(camp.startDate)} · Deadline {formatShortDate(camp.applicationDeadline)}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busyId === camp.id}
                    onClick={() => setRejectTarget(camp)}
                    className="neu-btn-flat inline-flex items-center gap-1.5 px-4 py-2 text-xs text-rose-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={busyId === camp.id}
                    onClick={() => handleModerate(camp, 'PUBLISHED')}
                    className="neu-btn-primary inline-flex items-center gap-1.5 px-5 py-2 text-xs disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve &amp; Publish
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectTarget ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="neu-surface w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Reject Campaign: {rejectTarget.title}</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Rejection Reason</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="neu-inset w-full p-3 text-xs text-slate-900 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="neu-btn-flat px-4 py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  await handleModerate(target, 'REJECTED', reason);
                }}
                className="neu-btn-primary px-4 py-2 text-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <DisconnectedNoticeModal
        open={Boolean(noticeAction)}
        onClose={() => setNoticeAction(null)}
        actionLabel={noticeAction || undefined}
        variant="neu"
      />
    </div>
  );
}
