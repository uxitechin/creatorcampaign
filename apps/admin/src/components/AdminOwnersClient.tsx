'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BusinessOwner } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal, formatShortDate } from '@promo/shared-ui';
import { Search, CheckCircle2, Ban, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';

export function AdminOwnersClient({ initialOwners }: { initialOwners: BusinessOwner[] }) {
  const router = useRouter();
  const [activeOverrides, setActiveOverrides] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    fullName: '',
    email: '',
    businessName: '',
    businessType: 'BRAND' as 'BRAND' | 'AGENCY' | 'COORDINATOR',
    phone: '',
    city: '',
  });
  const [noticeAction, setNoticeAction] = useState<string | null>(null);
  const supabaseConnected = isSupabaseConfigured();

  const owners = useMemo(
    () =>
      initialOwners.map((item) => ({
        ...item,
        isActive: activeOverrides[item.id] ?? item.isActive,
      })),
    [initialOwners, activeOverrides]
  );

  const filtered = owners.filter((o) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      o.businessName.toLowerCase().includes(q) ||
      o.fullName.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q)
    );
  });

  const handleToggleActive = async (owner: BusinessOwner) => {
    const nextActive = !owner.isActive;
    const actionLabel = nextActive ? `Activate ${owner.businessName}` : `Deactivate ${owner.businessName}`;

    if (!supabaseConnected) {
      setNoticeAction(actionLabel);
      toast.info('Owner activation changes require connected Supabase backend.');
      return;
    }

    setBusyId(owner.id);
    try {
      const res = await fetch('/api/admin/owners', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: owner.userId, isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update owner account.');
        return;
      }
      toast.success(`${actionLabel} completed.`);
      setActiveOverrides((prev) => ({ ...prev, [owner.id]: nextActive }));
      router.refresh();
    } catch {
      toast.error('Network error while updating owner status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInviteOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConnected) {
      setInviteOpen(false);
      setNoticeAction(`Invite Business Owner (${inviteForm.email || 'New Owner'})`);
      return;
    }

    setInviting(true);
    try {
      const res = await fetch('/api/admin/owners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not invite owner.');
        return;
      }
      toast.success(`Invitation email sent to ${inviteForm.email}.`);
      setInviteOpen(false);
      setInviteForm({
        fullName: '',
        email: '',
        businessName: '',
        businessType: 'BRAND',
        phone: '',
        city: '',
      });
      router.refresh();
    } catch {
      toast.error('Network error while sending invitation.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Business Owners</h1>
          <p className="mt-1 text-xs font-medium text-slate-600">
            View registered brands, agencies, and coordinators; invite owners or toggle account status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search business or email..."
              className="neu-inset w-full pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="neu-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs shrink-0"
          >
            <UserPlus className="h-4 w-4" /> Invite Owner
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="neu-surface p-10 text-center text-xs font-semibold text-slate-600">
          No business owner accounts match your search yet.
        </div>
      ) : (
        <div className="neu-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300/70 text-slate-600">
                  <th className="py-3.5 px-4 font-extrabold">Business &amp; Contact</th>
                  <th className="py-3.5 px-4 font-extrabold">Type</th>
                  <th className="py-3.5 px-4 font-extrabold">City</th>
                  <th className="py-3.5 px-4 font-extrabold">Campaigns</th>
                  <th className="py-3.5 px-4 font-extrabold">Joined</th>
                  <th className="py-3.5 px-4 font-extrabold">Status</th>
                  <th className="py-3.5 px-4 font-extrabold text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/50">
                {filtered.map((owner) => (
                  <tr key={owner.id} className="hover:bg-white/35">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{owner.businessName}</div>
                      <div className="text-[11px] text-slate-600">{owner.fullName} · {owner.email}</div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-indigo-700">{owner.businessType}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{owner.city || '—'}</td>
                    <td className="py-3.5 px-4 font-extrabold text-slate-900">{owner.campaignsCount}</td>
                    <td className="py-3.5 px-4 text-slate-600">{formatShortDate(owner.createdAt)}</td>
                    <td className="py-3.5 px-4">
                      {owner.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-800">
                          <Ban className="h-3 w-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === owner.id}
                        onClick={() => handleToggleActive(owner)}
                        className="neu-btn-flat px-3 py-1.5 text-[11px] disabled:opacity-50"
                      >
                        {owner.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {inviteOpen ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="neu-surface w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Invite Business Owner</h2>
                <p className="text-xs text-slate-600">Send a secure onboarding link so the owner sets their own password.</p>
              </div>
              <button type="button" onClick={() => setInviteOpen(false)} aria-label="Close invite modal">
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleInviteOwner} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={inviteForm.fullName}
                    onChange={(e) => setInviteForm((f) => ({ ...f, fullName: e.target.value }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    value={inviteForm.businessName}
                    onChange={(e) => setInviteForm((f) => ({ ...f, businessName: e.target.value }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={inviteForm.businessType}
                    onChange={(e) => setInviteForm((f) => ({ ...f, businessType: e.target.value as 'BRAND' | 'AGENCY' | 'COORDINATOR' }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  >
                    <option value="BRAND">Brand / Business</option>
                    <option value="AGENCY">Agency</option>
                    <option value="COORDINATOR">Coordinator</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm((f) => ({ ...f, phone: e.target.value }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={inviteForm.city}
                    onChange={(e) => setInviteForm((f) => ({ ...f, city: e.target.value }))}
                    className="neu-inset w-full px-3 py-2 font-semibold text-slate-900"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setInviteOpen(false)} className="neu-btn-flat px-4 py-2">
                  Cancel
                </button>
                <button type="submit" disabled={inviting} className="neu-btn-primary px-5 py-2 disabled:opacity-60">
                  {inviting ? 'Sending Invite...' : 'Send Invite Email'}
                </button>
              </div>
            </form>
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
