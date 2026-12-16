'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Send,
  PlusCircle,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Filter,
  Search,
  ExternalLink,
  MessageCircle,
  UserCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

export default function CampaignInvitationsPage() {
  const {
    publisherProfile,
    campaigns,
    invitations,
    allCreators,
    allUsers,
    inviteCreatorToCampaign,
    updateInvitationStatus,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Form state for new invitation modal
  const [selectedCreatorId, setSelectedCreatorId] = useState<string>('creator-1');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [customCompensation, setCustomCompensation] = useState<number>(5000);
  const [customNote, setCustomNote] = useState<string>('');

  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);

  // Auto-select first campaign if available
  React.useEffect(() => {
    if (myCampaigns.length > 0 && !selectedCampaignId) {
      setSelectedCampaignId(myCampaigns[0].id);
    }
  }, [myCampaigns, selectedCampaignId]);

  const publisherInvitations = invitations.filter((inv) => inv.invited_by === publisherProfile.id);

  const filtered = publisherInvitations.filter((inv) => {
    if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const camp = campaigns.find((c) => c.id === inv.campaign_id);
      const creator = allCreators.find((c) => c.id === inv.creator_id);
      const user = allUsers.find((u) => u.id === creator?.user_id);
      const matchCamp = camp?.title.toLowerCase().includes(q);
      const matchName = user?.full_name.toLowerCase().includes(q);
      if (!matchCamp && !matchName) return false;
    }
    return true;
  });

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaignId || !selectedCreatorId) {
      toast.error('Please select both a creator and a campaign.');
      return;
    }

    inviteCreatorToCampaign(selectedCampaignId, selectedCreatorId);
    toast.success('Private campaign invitation sent successfully to creator!');
    setShowInviteModal(false);
    setCustomNote('');
  };

  const invitedCount = publisherInvitations.filter((i) => i.status === 'INVITED').length;
  const viewedCount = publisherInvitations.filter((i) => i.status === 'VIEWED').length;
  const appliedCount = publisherInvitations.filter((i) => i.status === 'APPLIED').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Send className="h-3.5 w-3.5 text-indigo-300" /> Private Outreach Pipeline
            </span>
            <span className="text-xs text-indigo-300">
              {publisherInvitations.length} Sent Invitations
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Direct Campaign Invitations</h1>
          <p className="mt-1 text-xs text-indigo-200 max-w-2xl leading-relaxed">
            Invite hand-picked creators to private or high-priority campaigns with custom compensation offers and personal briefing notes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Send Direct Invitation
        </button>
      </div>

      {/* Status Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-slate-400">Total Sent</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{publisherInvitations.length}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-amber-600 font-semibold">Pending Delivery</span>
          <div className="text-2xl font-extrabold text-amber-600 mt-1">{invitedCount}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-blue-600 font-semibold">Viewed by Creator</span>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">{viewedCount}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <span className="text-xs text-emerald-600 font-semibold">Applied / Accepted</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{appliedCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by creator name or campaign title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {['ALL', 'INVITED', 'VIEWED', 'APPLIED', 'DECLINED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All Invitations' : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Invitations Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Send className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Invitations Found</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            You have not sent direct invitations matching this filter. Click &ldquo;Send Direct Invitation&rdquo; to invite creators directly.
          </p>
          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" /> Send Direct Invitation
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                  <th className="py-3.5 px-4 font-semibold">Invited Creator</th>
                  <th className="py-3.5 px-4 font-semibold">Campaign</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold">Sent Date</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inv) => {
                  const camp = campaigns.find((c) => c.id === inv.campaign_id);
                  const creator = allCreators.find((c) => c.id === inv.creator_id);
                  const user = allUsers.find((u) => u.id === creator?.user_id);
                  const primarySoc = creator?.social_accounts?.[0];

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0">
                            {user?.full_name?.charAt(0) || 'C'}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{user?.full_name || 'Creator'}</div>
                            <div className="text-[11px] text-slate-500">
                              {primarySoc?.handle || '@creator'} &bull;{' '}
                              {(primarySoc?.current_followers || primarySoc?.current_subscribers || 10000).toLocaleString()}{' '}
                              Followers
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="font-semibold text-slate-900 truncate">{camp?.title || 'Campaign'}</div>
                        <div className="text-[11px] text-slate-500">
                          {camp?.platform} &bull; Budget: ₹{camp?.budget_min.toLocaleString()} &ndash; ₹
                          {camp?.budget_max.toLocaleString()}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            inv.status === 'APPLIED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : inv.status === 'VIEWED'
                              ? 'bg-blue-50 text-blue-700'
                              : inv.status === 'DECLINED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {inv.status === 'APPLIED' && <CheckCircle2 className="h-3 w-3" />}
                          {inv.status === 'VIEWED' && <Eye className="h-3 w-3" />}
                          {inv.status === 'INVITED' && <Clock className="h-3 w-3" />}
                          {inv.status === 'DECLINED' && <XCircle className="h-3 w-3" />}
                          {inv.status}
                        </span>
                      </td>

                      <td suppressHydrationWarning className="py-3.5 px-4 text-slate-600">
                        {new Date(inv.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/campaigns/${inv.campaign_id}`}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Campaign
                          </Link>
                          {inv.status === 'INVITED' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateInvitationStatus(inv.id, 'VIEWED');
                                toast.success('Status updated to Viewed');
                              }}
                              className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Simulate View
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
      )}

      {/* Send Invitation Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-base">Invite Creator to Campaign</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendInvite} className="space-y-4">
              {/* Creator Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Creator from Directory
                </label>
                <select
                  value={selectedCreatorId}
                  onChange={(e) => setSelectedCreatorId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 font-medium focus:border-indigo-600 focus:outline-none"
                >
                  {allCreators.map((c) => {
                    const u = allUsers.find((user) => user.id === c.user_id);
                    const soc = c.social_accounts?.[0];
                    return (
                      <option key={c.id} value={c.id}>
                        {u?.full_name || 'Creator'} ({soc?.handle || '@handle'} &bull;{' '}
                        {(soc?.current_followers || soc?.current_subscribers || 0).toLocaleString()} followers)
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Campaign Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Your Campaign
                </label>
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 font-medium focus:border-indigo-600 focus:outline-none"
                >
                  {myCampaigns.map((camp) => (
                    <option key={camp.id} value={camp.id}>
                      {camp.title} ({camp.platform} &bull; ₹{camp.budget_min.toLocaleString()} &ndash; ₹
                      {camp.budget_max.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Compensation Offer */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Proposed Compensation Offer (₹)
                </label>
                <input
                  type="number"
                  value={customCompensation}
                  onChange={(e) => setCustomCompensation(Number(e.target.value))}
                  min={1000}
                  step={500}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Personal Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Personal Invitation Briefing Note (Optional)
                </label>
                <textarea
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  rows={3}
                  placeholder="Hey, we love your recent reels! We have an exclusive high-visibility campaign and would love to collaborate..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/25"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
