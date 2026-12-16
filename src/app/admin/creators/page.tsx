'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  Ban,
  ShieldAlert,
  ExternalLink,
  Eye,
  TrendingUp,
  Download,
  Phone,
  Mail,
  MapPin,
  Save,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Profile, CreatorProfile } from '@/types';

export default function AdminCreatorsPage() {
  const {
    allUsers,
    allCreators,
    applications,
    suspendUser,
    restoreUser,
    updateUserAdminNotes,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCreator, setSelectedCreator] = useState<{ user: Profile; creator: CreatorProfile } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Suspension reason modal state
  const [suspendModalUser, setSuspendModalUser] = useState<Profile | null>(null);
  const [suspensionReason, setSuspensionReason] = useState('Terms of service violation');

  // Internal admin note state
  const [adminNote, setAdminNote] = useState('');

  // Combine user records with creator profiles
  const creatorRecords = allUsers
    .filter((u) => u.role === 'CREATOR')
    .map((user) => {
      const creator = allCreators.find((c) => c.user_id === user.id) || {
        id: `creator-${user.id}`,
        user_id: user.id,
        categories: ['General Lifestyle'],
        languages: ['English', 'Telugu'],
        expected_price_min: 2000,
        expected_price_max: 5000,
        contact_preferences: 'WhatsApp',
        profile_completion_percentage: 85,
        social_accounts: [
          {
            id: `soc-${user.id}`,
            creator_id: `creator-${user.id}`,
            platform: 'INSTAGRAM' as const,
            handle: `@${user.full_name.toLowerCase().replace(/\s+/g, '')}`,
            profile_url: 'https://instagram.com',
            current_followers: 15000,
            current_subscribers: 0,
            avg_reach: 45000,
            last_updated_at: new Date().toISOString(),
          },
        ],
      };
      return { user, creator };
    });

  const filtered = creatorRecords.filter(({ user, creator }) => {
    if (statusFilter === 'ACTIVE' && user.is_suspended) return false;
    if (statusFilter === 'SUSPENDED' && !user.is_suspended) return false;
    if (categoryFilter !== 'ALL' && !creator.categories.includes(categoryFilter)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = user.full_name.toLowerCase().includes(q);
      const matchEmail = user.email.toLowerCase().includes(q);
      const matchHandle = creator.social_accounts?.some((s) => s.handle.toLowerCase().includes(q));
      if (!matchName && !matchEmail && !matchHandle) return false;
    }
    return true;
  });

  const handleOpenSuspend = (user: Profile) => {
    setSuspendModalUser(user);
    setSuspensionReason('Violation of platform content standards or misleading engagement metrics.');
  };

  const handleConfirmSuspend = () => {
    if (!suspendModalUser) return;
    suspendUser(suspendModalUser.id, suspensionReason);
    toast.error(`Creator ${suspendModalUser.full_name} has been suspended.`);
    setSuspendModalUser(null);
    if (selectedCreator && selectedCreator.user.id === suspendModalUser.id) {
      setSelectedCreator(null);
    }
  };

  const handleRestore = (userId: string, name: string) => {
    restoreUser(userId);
    toast.success(`Account for ${name} restored to active status.`);
    if (selectedCreator && selectedCreator.user.id === userId) {
      setSelectedCreator({
        ...selectedCreator,
        user: { ...selectedCreator.user, is_suspended: false, is_active: true },
      });
    }
  };

  const handleSaveNote = () => {
    if (!selectedCreator) return;
    updateUserAdminNotes(selectedCreator.user.id, adminNote);
    toast.success('Internal administrator note saved to audit record.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <Users className="h-3.5 w-3.5 text-purple-300" /> Platform Talent Directory
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Creator Directory & Management</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Inspect registered creators, evaluate verified follower metrics vs historical snapshots, enforce safety guidelines, and manage account statuses.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-right">
          <span className="text-[10px] text-purple-200 uppercase font-semibold block">Total Talent Base</span>
          <span className="text-xl font-extrabold text-white">{creatorRecords.length} Creators</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search creator by name, handle, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            <option value="Lifestyle">Lifestyle</option>
            <option value="Food">Food</option>
            <option value="Tech">Tech</option>
            <option value="Fashion">Fashion</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* Creator Listing Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Creator & Handle</th>
                <th className="py-3.5 px-4 font-semibold">Categories</th>
                <th className="py-3.5 px-4 font-semibold">Reported Follower Reach</th>
                <th className="py-3.5 px-4 font-semibold">Profile Completion</th>
                <th className="py-3.5 px-4 font-semibold">Account Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(({ user, creator }) => {
                const primaryAccount = creator.social_accounts?.[0];
                const followers =
                  primaryAccount?.current_followers || primaryAccount?.current_subscribers || 10000;

                return (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-800 font-bold flex items-center justify-center shrink-0">
                          {user.full_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {user.full_name}
                            {!user.is_suspended && (
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                            )}
                          </div>
                          <div className="text-[11px] text-purple-700 font-semibold">
                            {primaryAccount?.handle || '@handle'} &bull; {user.city || 'Pan India'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {creator.categories.slice(0, 2).map((c) => (
                          <span key={c} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{followers.toLocaleString()}</div>
                      <span className="text-[10px] text-slate-400">
                        Reach: {(primaryAccount?.avg_reach || 40000).toLocaleString()}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${creator.profile_completion_percentage}%` }}
                          />
                        </div>
                        <span className="font-bold text-[11px] text-slate-700">
                          {creator.profile_completion_percentage}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {user.is_suspended ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                          <Ban className="h-3 w-3" /> Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCreator({ user, creator });
                            setAdminNote(user.admin_notes || '');
                          }}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" /> Dossier
                        </button>

                        {user.is_suspended ? (
                          <button
                            type="button"
                            onClick={() => handleRestore(user.id, user.full_name)}
                            className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenSuspend(user)}
                            className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Creator Dossier Inspector Modal */}
      {selectedCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-purple-700 text-white font-bold text-lg flex items-center justify-center">
                  {selectedCreator.user.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    {selectedCreator.user.full_name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{selectedCreator.user.email}</span>
                    <span>&bull;</span>
                    <span>{selectedCreator.user.phone || '+91 98765 43210'}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCreator(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Social Accounts & Historical Follower Telemetry */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Social Profiles & Follower Telemetry
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(selectedCreator.creator.social_accounts || []).map((acc) => (
                  <div key={acc.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-purple-900">{acc.platform}</span>
                      <a
                        href={acc.profile_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-purple-700 hover:underline flex items-center gap-1"
                      >
                        {acc.handle} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="flex items-baseline justify-between pt-1 border-t border-slate-200/60 text-xs">
                      <span className="text-slate-500">Live Followers:</span>
                      <span className="font-extrabold text-slate-900">
                        {(acc.current_followers || acc.current_subscribers).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Internal Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Administrator Internal Governance Notes
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows={3}
                placeholder="Record compliance history, identity verification checks, or moderation notes..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-purple-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-4 py-2 text-xs font-bold text-white hover:bg-purple-600 transition-colors"
              >
                <Save className="h-3.5 w-3.5" /> Save Internal Note
              </button>
            </div>

            {/* Account Status Interventions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                {selectedCreator.user.is_suspended && (
                  <span className="text-xs text-rose-600 font-semibold block">
                    Suspended Reason: {selectedCreator.user.suspension_reason}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {selectedCreator.user.is_suspended ? (
                  <button
                    type="button"
                    onClick={() => handleRestore(selectedCreator.user.id, selectedCreator.user.full_name)}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Restore Account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenSuspend(selectedCreator.user)}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Suspend Creator Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCreator(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account Suspension Confirmation Dialog */}
      {suspendModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="h-10 w-10 rounded-xl bg-rose-100 flex items-center justify-center">
                <Ban className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Suspend Creator Account</h3>
                <p className="text-xs text-slate-500">Restricts application privileges across the platform</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to suspend <strong>{suspendModalUser.full_name}</strong>? Historical applications and campaign records will remain preserved for audit compliance.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrative Suspension Reason (Mandatory)
              </label>
              <textarea
                value={suspensionReason}
                onChange={(e) => setSuspensionReason(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-rose-600 focus:outline-none"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendModalUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSuspend}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 shadow-md shadow-rose-600/30"
              >
                Confirm Account Suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
