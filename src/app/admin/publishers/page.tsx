'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  Ban,
  ShieldCheck,
  ExternalLink,
  Eye,
  Megaphone,
  Download,
  Phone,
  Mail,
  MapPin,
  Save,
  Globe,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Profile, PublisherProfile, PublisherType } from '@/types';

export default function AdminPublishersPage() {
  const {
    allUsers,
    publisherProfile,
    campaigns,
    applications,
    suspendUser,
    restoreUser,
    updateUserAdminNotes,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedPublisher, setSelectedPublisher] = useState<{
    user: Profile;
    profile: PublisherProfile;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [suspendModalUser, setSuspendModalUser] = useState<Profile | null>(null);
  const [suspensionReason, setSuspensionReason] = useState('Campaign payment non-compliance');
  const [adminNote, setAdminNote] = useState('');

  // Combine publishers from users and publisher profiles
  const publisherRecords = allUsers
    .filter((u) => u.role === 'PUBLISHER')
    .map((user) => {
      const profile: PublisherProfile = {
        id: `pub-${user.id}`,
        user_id: user.id,
        organization_name: user.display_name || user.full_name || 'Publisher Org',
        publisher_type: (user.id === 'user-publisher-1' ? 'AGENCY' : 'BRAND') as PublisherType,
        website_url: 'https://sparkmedia.in',
        city: user.city || 'Hyderabad',
        verified: true,
        industry: 'Influencer Marketing',
        services: 'Talent Scouting, Campaign Briefings, Payment Escrow',
        represented_brands: 'FreshRoot Organics, NovaTech, Sri Valli Silks',
        description: 'Regional brand orchestrator executing multi-channel influencer promotions.',
      };
      return { user, profile };
    });

  const filtered = publisherRecords.filter(({ user, profile }) => {
    if (statusFilter === 'ACTIVE' && user.is_suspended) return false;
    if (statusFilter === 'SUSPENDED' && !user.is_suspended) return false;
    if (typeFilter !== 'ALL' && profile.publisher_type !== typeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = user.full_name.toLowerCase().includes(q);
      const matchOrg = profile.organization_name.toLowerCase().includes(q);
      const matchEmail = user.email.toLowerCase().includes(q);
      if (!matchName && !matchOrg && !matchEmail) return false;
    }
    return true;
  });

  const handleOpenSuspend = (user: Profile) => {
    setSuspendModalUser(user);
    setSuspensionReason('Delinquent creator payments or unapproved promotional guidelines.');
  };

  const handleConfirmSuspend = () => {
    if (!suspendModalUser) return;
    suspendUser(suspendModalUser.id, suspensionReason);
    toast.error(`Publisher ${suspendModalUser.full_name} has been suspended.`);
    setSuspendModalUser(null);
    if (selectedPublisher && selectedPublisher.user.id === suspendModalUser.id) {
      setSelectedPublisher(null);
    }
  };

  const handleRestore = (userId: string, name: string) => {
    restoreUser(userId);
    toast.success(`Publisher ${name} restored to good standing.`);
    if (selectedPublisher && selectedPublisher.user.id === userId) {
      setSelectedPublisher({
        ...selectedPublisher,
        user: { ...selectedPublisher.user, is_suspended: false, is_active: true },
      });
    }
  };

  const handleSaveNote = () => {
    if (!selectedPublisher) return;
    updateUserAdminNotes(selectedPublisher.user.id, adminNote);
    toast.success('Internal administrator note saved to audit log.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <Building2 className="h-3.5 w-3.5 text-purple-300" /> Unified Publisher Management
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Publisher Directory & Governance</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Monitor registered Brands, Marketing Agencies, and Independent Campaign Coordinators under one centralized management system.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-right">
          <span className="text-[10px] text-purple-200 uppercase font-semibold block">Registered Publishers</span>
          <span className="text-xl font-extrabold text-white">{publisherRecords.length} Organizations</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search organization name, contact person, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 font-medium focus:border-purple-600 focus:outline-none"
          >
            <option value="ALL">All Publisher Types</option>
            <option value="BRAND">Brands</option>
            <option value="AGENCY">Marketing Agencies</option>
            <option value="COORDINATOR">Independent Coordinators</option>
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

      {/* Publisher Listing Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Organization & Contact</th>
                <th className="py-3.5 px-4 font-semibold">Publisher Subtype</th>
                <th className="py-3.5 px-4 font-semibold">Location</th>
                <th className="py-3.5 px-4 font-semibold">Campaigns Managed</th>
                <th className="py-3.5 px-4 font-semibold">Account Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(({ user, profile }) => {
                const orgCampaigns = campaigns.filter((c) => c.publisher_id === 'pub-1');
                const orgApps = applications.filter((a) => orgCampaigns.some((c) => c.id === a.campaign_id));

                return (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0">
                          {profile.organization_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {profile.organization_name}
                            {profile.verified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Contact: {user.full_name} &bull; {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        {profile.publisher_type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">{profile.city}</td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{orgCampaigns.length} Campaigns</div>
                      <span className="text-[10px] text-slate-400">{orgApps.length} Applicants Received</span>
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
                            setSelectedPublisher({ user, profile });
                            setAdminNote(user.admin_notes || '');
                          }}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" /> Dossier
                        </button>

                        {user.is_suspended ? (
                          <button
                            type="button"
                            onClick={() => handleRestore(user.id, profile.organization_name)}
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

      {/* Publisher Dossier Inspector Modal */}
      {selectedPublisher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-indigo-700 text-white font-bold text-lg flex items-center justify-center">
                  {selectedPublisher.profile.organization_name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    {selectedPublisher.profile.organization_name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{selectedPublisher.profile.publisher_type}</span>
                    <span>&bull;</span>
                    <span>{selectedPublisher.profile.city}</span>
                    <span>&bull;</span>
                    <a
                      href={selectedPublisher.profile.website_url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-700 hover:underline flex items-center gap-0.5"
                    >
                      Website <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPublisher(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Business Attributes */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Represented Brands</span>
                <span className="font-semibold text-slate-800 mt-1 block">
                  {selectedPublisher.profile.represented_brands || 'Direct Business Brand'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Services & Focus</span>
                <span className="font-semibold text-slate-800 mt-1 block">
                  {selectedPublisher.profile.services || 'Promotional Campaigns'}
                </span>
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
                placeholder="Record verified tax details, client references, payment escrow records, or compliance remarks..."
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
                {selectedPublisher.user.is_suspended && (
                  <span className="text-xs text-rose-600 font-semibold block">
                    Suspended Reason: {selectedPublisher.user.suspension_reason}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {selectedPublisher.user.is_suspended ? (
                  <button
                    type="button"
                    onClick={() => handleRestore(selectedPublisher.user.id, selectedPublisher.profile.organization_name)}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Restore Account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenSuspend(selectedPublisher.user)}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    Suspend Publisher
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPublisher(null)}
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
                <h3 className="font-extrabold text-slate-900 text-base">Suspend Publisher Account</h3>
                <p className="text-xs text-slate-500">Restricts campaign publishing privileges across the platform</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to suspend <strong>{suspendModalUser.full_name}</strong>? Existing published campaigns will be paused, and no new proposals can be received.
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
                Confirm Publisher Suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
