'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { InfluencerApplication } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import {
  BrandMark,
  DisconnectedNoticeModal,
  OwnerActionButton,
  formatBudgetModeLabel,
  formatCompactNumber,
  formatCurrency,
} from '@promo/shared-ui';
import { Eye, CheckCircle2, XCircle, ExternalLink, X, Phone, Mail, ListChecks } from 'lucide-react';
import { toast } from 'sonner';

function formatCompensationDisplay(app: InfluencerApplication): { primary: string; secondary: string } {
  if (app.budgetMode === 'PROFILE_BASED') {
    return {
      primary: app.expectedCharges && app.expectedCharges > 0 ? formatCurrency(app.expectedCharges) : 'Profile-Based',
      secondary: formatBudgetModeLabel(app.budgetMode),
    };
  }
  const amount = app.expectedCharges ?? app.campaignBudget;
  return {
    primary: formatCurrency(amount),
    secondary: `${formatBudgetModeLabel(app.budgetMode)} · ${app.budgetAccepted ? 'Accepted' : 'Proposed Quote'}`,
  };
}

function formatCustomAnswerValue(value: unknown, inputType?: string): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : 'None selected';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  const str = String(value ?? '').trim();
  if (!str) return 'Not provided';
  if (inputType === 'NUMBER' && !Number.isNaN(Number(str))) {
    return Number(str).toLocaleString();
  }
  return str;
}

function ApplicationDecisionButtons({
  app,
  disabled,
  size = 'sm',
  onDecision,
}: {
  app: InfluencerApplication;
  disabled: boolean;
  size?: 'sm' | 'md';
  onDecision: (action: 'ACCEPTED' | 'REJECTED', app: InfluencerApplication) => void;
}) {
  if (app.status === 'ACCEPTED') {
    return (
      <span
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E5F9F1] border border-[#A7F3D0] font-extrabold text-[#0A7D53] ${
          size === 'md' ? 'px-4 py-2.5 text-xs' : 'px-3 py-1.5 text-[11px]'
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" /> Accepted
      </span>
    );
  }

  if (app.status === 'REJECTED') {
    return (
      <span
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 font-extrabold text-rose-700 ${
          size === 'md' ? 'px-4 py-2.5 text-xs' : 'px-3 py-1.5 text-[11px]'
        }`}
      >
        <XCircle className="h-3.5 w-3.5" /> Rejected
      </span>
    );
  }

  if (size === 'md') {
    return (
      <>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDecision('REJECTED', app)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-extrabold text-rose-700 disabled:opacity-50"
        >
          <XCircle className="h-4 w-4" /> Reject
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDecision('ACCEPTED', app)}
          className="clay-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" /> Accept Influencer
        </button>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onDecision('ACCEPTED', app)}
        className="rounded-xl bg-[#E5F9F1] border border-[#A7F3D0] px-2.5 py-1.5 text-[11px] font-extrabold text-[#0A7D53] hover:bg-[#D1FAE5] disabled:opacity-50"
      >
        Accept
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onDecision('REJECTED', app)}
        className="rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
      >
        Reject
      </button>
    </>
  );
}

export function InterestedInfluencersClient({
  initialApplications,
}: {
  initialApplications: InfluencerApplication[];
}) {
  const router = useRouter();
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, InfluencerApplication['status']>
  >({});
  const [selectedApp, setSelectedApp] = useState<InfluencerApplication | null>(null);
  const [noticeAction, setNoticeAction] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const supabaseConnected = isSupabaseConfigured();

  const applications = useMemo(
    () =>
      initialApplications.map((item) => ({
        ...item,
        status: statusOverrides[item.id] ?? item.status,
      })),
    [initialApplications, statusOverrides]
  );

  const handleDecision = async (action: 'ACCEPTED' | 'REJECTED', app: InfluencerApplication) => {
    const label = action === 'ACCEPTED' ? 'Accept' : 'Reject';
    if (!supabaseConnected) {
      setNoticeAction(`${label} application from ${app.fullName}`);
      toast.info('Status updates require live Supabase backend.');
      return;
    }

    setSubmittingId(app.id);
    try {
      const res = await fetch(`/api/applications/${app.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: action }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update application status.');
      } else {
        toast.success(`Application ${label.toLowerCase()}ed.`);
        setStatusOverrides((prev) => ({ ...prev, [app.id]: action }));
        if (selectedApp?.id === app.id) {
          setSelectedApp((prev) => (prev ? { ...prev, status: action } : null));
        }
        router.refresh();
      }
    } catch {
      toast.error('Network error while updating application.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="clay-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1F1A17]">Interested Influencers</h1>
          <p className="mt-1 text-xs text-[#665951]">
            Review applications submitted for your campaigns. Accepted applications appear in Selected Influencers.
          </p>
        </div>
        <OwnerActionButton
          href="/influencers/selected"
          icon={<CheckCircle2 className="h-3.5 w-3.5 text-white" />}
          size="sm"
          className="w-full sm:w-auto shrink-0"
        >
          Selected Influencers
        </OwnerActionButton>
      </div>

      {applications.length === 0 ? (
        <div className="clay-card p-12 text-center text-xs font-semibold text-[#665951] space-y-3">
          <div className="flex justify-center">
            <BrandMark size="md" variant="full" />
          </div>
          <p>No influencer applications received yet for your campaigns.</p>
        </div>
      ) : (
        <>
          {/* Mobile Card View (360px - 767px) */}
          <div className="space-y-4 md:hidden">
            {applications.map((app) => (
              <div key={app.id} className="clay-card p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-extrabold text-[#1F1A17]">{app.fullName}</div>
                    <div className="text-xs font-semibold text-[#665951]">{app.campaignTitle}</div>
                    <div className="text-[11px] font-bold text-[#D94524]">{app.location}</div>
                  </div>
                  <span className="rounded-full bg-[#FFE6D9] px-2.5 py-1 text-[10px] font-extrabold text-[#C93B1B]">
                    {app.status}
                  </span>
                </div>

                <div className="clay-inset grid grid-cols-2 gap-3 p-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-[#665951] block">IG / YT Reach</span>
                    <strong className="text-[#1F1A17]">
                      {formatCompactNumber(app.instagramFollowers)} / {formatCompactNumber(app.youtubeSubscribers)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#665951] block">Compensation</span>
                    <strong className="text-[#0A7D53]">{formatCompensationDisplay(app).primary}</strong>
                    <span className="block text-[10px] text-[#665951]">{formatBudgetModeLabel(app.budgetMode)}</span>
                  </div>
                </div>

                {app.customAnswers && app.customAnswers.length > 0 ? (
                  <div className="rounded-xl bg-[#FAF2EA] px-3 py-2 text-[11px] font-semibold text-[#544942] flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-[#D94524]" />
                    {app.customAnswers.length} campaign requirement response{app.customAnswers.length === 1 ? '' : 's'}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedApp(app)}
                    className="clay-btn-secondary flex-1 inline-flex items-center justify-center gap-1 py-2.5 text-xs font-bold"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                  <ApplicationDecisionButtons
                    app={app}
                    disabled={submittingId === app.id}
                    size="md"
                    onDecision={handleDecision}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block clay-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7D9CD] bg-[#FAF2EA] text-[#544942]">
                    <th className="py-3.5 px-4 font-extrabold">Influencer &amp; Contact</th>
                    <th className="py-3.5 px-4 font-extrabold">Instagram</th>
                    <th className="py-3.5 px-4 font-extrabold">YouTube</th>
                    <th className="py-3.5 px-4 font-extrabold">Charges &amp; Budget</th>
                    <th className="py-3.5 px-4 font-extrabold">Availability</th>
                    <th className="py-3.5 px-4 font-extrabold">Status</th>
                    <th className="py-3.5 px-4 font-extrabold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3D8]">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-white/50">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-[#1F1A17]">{app.fullName}</div>
                        <div className="text-[11px] font-semibold text-[#665951]">
                          {app.campaignTitle}{app.location ? ` · ${app.location}` : ''}
                        </div>
                        <div className="text-[10px] text-[#75665D]">
                          {app.mobileNumber}{app.email ? ` · ${app.email}` : ''}
                        </div>
                        {app.customAnswers && app.customAnswers.length > 0 ? (
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#D94524]">
                            <ListChecks className="h-3 w-3" /> {app.customAnswers.length} Q&amp;A response{app.customAnswers.length === 1 ? '' : 's'}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4">
                        {app.instagramUrl ? (
                          <div>
                            <a href={app.instagramUrl} target="_blank" rel="noreferrer" className="text-[#D94524] hover:underline inline-flex items-center gap-1 font-bold">
                              Profile <ExternalLink className="h-3 w-3" />
                            </a>
                            <div className="text-[11px] text-[#544942]">{formatCompactNumber(app.instagramFollowers)} followers</div>
                          </div>
                        ) : (
                          <span className="text-[#847267]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {app.youtubeUrl ? (
                          <div>
                            <a href={app.youtubeUrl} target="_blank" rel="noreferrer" className="text-[#D94524] hover:underline inline-flex items-center gap-1 font-bold">
                              Channel <ExternalLink className="h-3 w-3" />
                            </a>
                            <div className="text-[11px] text-[#544942]">{formatCompactNumber(app.youtubeSubscribers)} subs</div>
                          </div>
                        ) : (
                          <span className="text-[#847267]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-[#0A7D53]">
                          {formatCompensationDisplay(app).primary}
                        </div>
                        <div className="text-[10px] font-semibold text-[#665951]">
                          {formatCompensationDisplay(app).secondary}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[180px]">
                        <div className="font-semibold text-[#1F1A17] truncate">{app.availability}</div>
                        <div className="text-[10px] text-[#665951] truncate">{app.additionalNotes}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="rounded-full bg-[#FFE6D9] px-2.5 py-0.5 text-[10px] font-extrabold text-[#C93B1B]">
                          {app.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="clay-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </button>
                          <ApplicationDecisionButtons
                            app={app}
                            disabled={submittingId === app.id}
                            size="sm"
                            onDecision={handleDecision}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Application Detail Modal */}
      {selectedApp ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs">
          <div className="clay-panel w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-[#E7D9CD] pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#1F1A17]">{selectedApp.fullName}</h2>
                <p className="text-xs font-semibold text-[#665951]">{selectedApp.campaignTitle} · {selectedApp.location}</p>
              </div>
              <button type="button" onClick={() => setSelectedApp(null)} aria-label="Close application details" className="text-[#665951] hover:text-[#1F1A17]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="clay-inset p-3.5">
                <span className="text-[10px] font-bold text-[#665951] block">Contact</span>
                <div className="mt-1 font-bold text-[#1F1A17] inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {selectedApp.mobileNumber}</div>
                {selectedApp.email ? (
                  <div className="mt-0.5 text-[11px] text-[#544942] flex items-center gap-1"><Mail className="h-3 w-3" /> {selectedApp.email}</div>
                ) : null}
                {selectedApp.location ? (
                  <div className="mt-0.5 text-[11px] text-[#665951]">City: {selectedApp.location}</div>
                ) : null}
              </div>
              <div className="clay-inset p-3.5">
                <span className="text-[10px] font-bold text-[#665951] block">Budget Mode &amp; Quote</span>
                <strong className="text-base text-[#0A7D53]">{formatCompensationDisplay(selectedApp).primary}</strong>
                <span className="block text-[10px] font-semibold text-[#544942]">
                  {formatCompensationDisplay(selectedApp).secondary}
                </span>
              </div>
              <div className="clay-inset p-3.5">
                <span className="text-[10px] font-bold text-[#665951] block">Instagram Profile</span>
                <strong className="text-base text-[#1F1A17]">{selectedApp.instagramFollowers.toLocaleString()} followers</strong>
                {selectedApp.instagramUrl ? (
                  <a
                    href={selectedApp.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#D94524] hover:underline break-all"
                  >
                    Open Instagram <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : null}
              </div>
              <div className="clay-inset p-3.5">
                <span className="text-[10px] font-bold text-[#665951] block">YouTube Channel</span>
                <strong className="text-base text-[#1F1A17]">{selectedApp.youtubeSubscribers.toLocaleString()} subscribers</strong>
                {selectedApp.youtubeUrl ? (
                  <a
                    href={selectedApp.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#D94524] hover:underline break-all"
                  >
                    Open YouTube <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="block mt-1 text-[11px] text-[#75665D]">Not included</span>
                )}
              </div>
            </div>

            {((selectedApp.customAnswers && selectedApp.customAnswers.length > 0) ||
              (selectedApp.requirementsSnapshot && selectedApp.requirementsSnapshot.length > 0)) ? (
              <div className="clay-card p-4 text-xs space-y-3">
                <div className="font-extrabold text-[#D94524] flex items-center gap-1.5">
                  <ListChecks className="h-4 w-4" /> Campaign Requirement Answers
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(selectedApp.requirementsSnapshot && selectedApp.requirementsSnapshot.length > 0
                    ? selectedApp.requirementsSnapshot.map((req) => {
                        const matched = selectedApp.customAnswers?.find(
                          (ans) => ans.requirementId === req.id
                        );
                        return {
                          id: req.id,
                          title: matched?.title || req.title,
                          inputType: matched?.inputType || req.inputType,
                          value: matched?.value ?? '',
                        };
                      })
                    : (selectedApp.customAnswers ?? []).map((ans) => ({
                        id: ans.requirementId,
                        title: ans.title,
                        inputType: ans.inputType,
                        value: ans.value,
                      }))
                  ).map((item) => (
                    <div key={item.id} className="clay-inset p-3 space-y-0.5">
                      <span className="text-[10px] font-bold text-[#665951] block">
                        {item.title}
                      </span>
                      <strong className="text-xs font-extrabold text-[#1F1A17] wrap-break-word">
                        {formatCustomAnswerValue(item.value, item.inputType)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {(selectedApp.availability || selectedApp.preferredTimings || selectedApp.additionalNotes) ? (
              <div className="clay-card p-4 text-xs space-y-1.5">
                <div className="font-extrabold text-[#D94524]">Availability &amp; Notes</div>
                {(selectedApp.availability || selectedApp.preferredTimings) ? (
                  <p className="font-semibold text-[#1F1A17]">
                    {selectedApp.availability || 'Flexible'}{selectedApp.preferredTimings ? ` (${selectedApp.preferredTimings})` : ''}
                  </p>
                ) : null}
                <p className="text-[#544942] leading-relaxed">{selectedApp.additionalNotes || 'No extra notes provided.'}</p>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <ApplicationDecisionButtons
                app={selectedApp}
                disabled={submittingId === selectedApp.id}
                size="md"
                onDecision={handleDecision}
              />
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
    </div>
  );
}
