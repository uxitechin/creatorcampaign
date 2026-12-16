'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { DisconnectedNoticeModal, OwnerActionButton } from '@promo/shared-ui';
import { isSupabaseConfigured } from '@promo/supabase';
import { toast } from 'sonner';

export function CampaignManageControl({
  campaignId,
  campaignTitle,
  currentStatus,
}: {
  campaignId: string;
  campaignTitle: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [manageOpen, setManageOpen] = useState(false);
  const [noticeAction, setNoticeAction] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const supabaseConnected = isSupabaseConfigured();

  const triggerCampaignAction = async (
    actionName: string,
    apiAction: 'SUBMIT_FOR_APPROVAL' | 'CLOSE' | 'COMPLETE'
  ) => {
    if (!supabaseConnected) {
      setManageOpen(false);
      setNoticeAction(`${actionName} (${campaignTitle})`);
      toast.info('Campaign updates require live Supabase backend.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: apiAction }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update campaign.');
        return;
      }
      toast.success(`Updated: ${actionName}`);
      setManageOpen(false);
      router.refresh();
    } catch {
      toast.error('Network error while updating campaign.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <OwnerActionButton
        type="button"
        size="sm"
        icon={<SlidersHorizontal className="h-3.5 w-3.5 text-white" />}
        onClick={() => setManageOpen(true)}
        className="w-full sm:w-auto"
      >
        Manage Campaign
      </OwnerActionButton>

      {manageOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage campaign options"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
        >
          <div className="clay-panel w-full max-w-md p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#FFE6D9] px-2.5 py-0.5 text-[10px] font-extrabold text-[#C93B1B]">
                  {currentStatus.replace('_', ' ')}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-[#1F1A17]">Manage Campaign</h3>
                <p className="mt-0.5 text-xs text-[#665951]">{campaignTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                aria-label="Close manage campaign dialog"
                className="clay-btn-secondary flex h-9 w-9 items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => triggerCampaignAction('Submitted for Admin Approval', 'SUBMIT_FOR_APPROVAL')}
                className="clay-btn-secondary w-full min-h-[48px] px-4 py-3 text-left text-xs font-bold disabled:opacity-60"
              >
                Submit Brief for Admin Review
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => triggerCampaignAction('Campaign Closed', 'CLOSE')}
                className="clay-btn-secondary w-full min-h-[48px] px-4 py-3 text-left text-xs font-bold disabled:opacity-60"
              >
                Close Campaign Applications
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => triggerCampaignAction('Promotion Marked Completed', 'COMPLETE')}
                className="clay-btn-secondary w-full min-h-[48px] px-4 py-3 text-left text-xs font-bold disabled:opacity-60"
              >
                Mark Promotion as Completed
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <DisconnectedNoticeModal
        open={Boolean(noticeAction)}
        onClose={() => setNoticeAction(null)}
        actionLabel={noticeAction || undefined}
        variant="clay"
      />
    </>
  );
}
