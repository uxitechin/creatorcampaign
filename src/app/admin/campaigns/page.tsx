'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Megaphone,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  Eye,
  Search,
  Filter,
  Users,
  Calendar,
  AlertTriangle,
  Clock,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Campaign, CampaignStatus } from '@/types';

export default function AdminCampaignsPage() {
  const {
    campaigns,
    applications,
    approveCampaign,
    rejectCampaign,
    updateCampaignStatus,
    logAuditEvent,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCamp, setSelectedCamp] = useState<Campaign | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Rejection modal
  const [rejectModalCamp, setRejectModalCamp] = useState<Campaign | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Campaign brief does not meet platform compensation standards.');

  const filtered = campaigns.filter((camp) => {
    if (statusFilter === 'ACTIVE' && camp.status !== 'ACTIVE') return false;
    if (statusFilter === 'PAUSED' && camp.status !== 'PAUSED') return false;
    if (statusFilter === 'CLOSED' && camp.status !== 'CLOSED') return false;
    if (statusFilter === 'PENDING' && camp.status !== 'PENDING_APPROVAL' && camp.moderation_status !== 'PENDING_REVIEW')
      return false;
    if (statusFilter === 'REJECTED' && camp.moderation_status !== 'REJECTED') return false;

    if (platformFilter !== 'ALL' && camp.platform !== platformFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = camp.title.toLowerCase().includes(q);
      const matchBrand = camp.brand_name.toLowerCase().includes(q);
      const matchCat = camp.category.toLowerCase().includes(q);
      if (!matchTitle && !matchBrand && !matchCat) return false;
    }
    return true;
  });

  const handleApprove = (campId: string, title: string) => {
    approveCampaign(campId);
    toast.success(`Campaign "${title}" approved and live for creators!`);
    if (selectedCamp && selectedCamp.id === campId) {
      setSelectedCamp({ ...selectedCamp, status: 'ACTIVE', moderation_status: 'APPROVED' });
    }
  };

  const handleOpenReject = (camp: Campaign) => {
    setRejectModalCamp(camp);
    setRejectionReason('Campaign brief requires clearer deliverable timelines and verified cash terms.');
  };

  const handleConfirmReject = () => {
    if (!rejectModalCamp) return;
    rejectCampaign(rejectModalCamp.id, rejectionReason);
    toast.warning(`Campaign "${rejectModalCamp.title}" rejected/paused with reason recorded.`);
    setRejectModalCamp(null);
    if (selectedCamp && selectedCamp.id === rejectModalCamp.id) {
      setSelectedCamp({ ...selectedCamp, status: 'PAUSED', moderation_status: 'REJECTED' });
    }
  };

  const handleTogglePause = (camp: Campaign) => {
    if (camp.status === 'ACTIVE') {
      updateCampaignStatus(camp.id, 'PAUSED');
      logAuditEvent('CAMPAIGN_PAUSED', 'CAMPAIGN', camp.id, 'ACTIVE', 'PAUSED', 'Admin temporarily paused public discovery');
      toast.info(`Campaign "${camp.title}" paused.`);
    } else {
      updateCampaignStatus(camp.id, 'ACTIVE');
      logAuditEvent('CAMPAIGN_RESUMED', 'CAMPAIGN', camp.id, 'PAUSED', 'ACTIVE', 'Admin resumed campaign');
      toast.success(`Campaign "${camp.title}" resumed to active discovery.`);
    }
  };

  const pendingCount = campaigns.filter(
    (c) => c.status === 'PENDING_APPROVAL' || c.moderation_status === 'PENDING_REVIEW'
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <Megaphone className="h-3.5 w-3.5 text-purple-300" /> Central Campaign Moderation Hub
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Campaign Operations & Compliance</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Verify promotional briefs, inspect budget transparency, approve compliant campaigns, or request adjustments before public creator discovery.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-right">
          <span className="text-[10px] text-purple-200 uppercase font-semibold block">Total Registry</span>
          <span className="text-xl font-extrabold text-white">{campaigns.length} Campaigns</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, brand name, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-xs text-slate-900 focus:border-purple-600 focus:outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
            {['ALL', 'ACTIVE', 'PAUSED', 'CLOSED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Campaigns' : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Campaign Registry Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Campaign Brief</th>
                <th className="py-3.5 px-4 font-semibold">Publisher & Brand</th>
                <th className="py-3.5 px-4 font-semibold">Platform & Type</th>
                <th className="py-3.5 px-4 font-semibold">Compensation</th>
                <th className="py-3.5 px-4 font-semibold">Applications</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Moderator Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((camp) => {
                const campApps = applications.filter((a) => a.campaign_id === camp.id);

                return (
                  <tr key={camp.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="font-bold text-slate-900 truncate">{camp.title}</div>
                      <div className="text-[10px] text-slate-400">
                        Min: {camp.min_followers.toLocaleString()}+ Followers &bull; {camp.location}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {camp.brand_name}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                        {camp.platform}
                      </span>
                      <span className="block text-[10px] text-slate-500 mt-0.5 font-medium">
                        {camp.campaign_type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-emerald-600">
                      ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900">{campApps.length}</span>
                      <span className="text-[10px] text-slate-400 block">Proposals</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          camp.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : camp.status === 'PAUSED'
                            ? 'bg-amber-50 text-amber-700'
                            : camp.moderation_status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {camp.moderation_status === 'REJECTED' ? 'REJECTED' : camp.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCamp(camp)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" /> Brief
                        </button>

                        {camp.status !== 'ACTIVE' ? (
                          <button
                            type="button"
                            onClick={() => handleApprove(camp.id, camp.title)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition-colors"
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleTogglePause(camp)}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            Pause
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenReject(camp)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                          title="Reject / Request Changes"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campaign Brief Inspector Modal */}
      {selectedCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full uppercase">
                  {selectedCamp.platform} &bull; {selectedCamp.campaign_type}
                </span>
                <h3 className="font-extrabold text-slate-900 text-lg mt-1">{selectedCamp.title}</h3>
                <p className="text-xs text-slate-500">Brand: {selectedCamp.brand_name} &bull; Category: {selectedCamp.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCamp(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-900 uppercase tracking-wider">Campaign Overview</span>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600 leading-relaxed border border-slate-100">
                {selectedCamp.description}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Budget Range</span>
                <span className="font-bold text-emerald-600 text-sm mt-0.5 block">
                  ₹{selectedCamp.budget_min.toLocaleString()} &ndash; ₹{selectedCamp.budget_max.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Min Followers</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {selectedCamp.min_followers.toLocaleString()}+
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <span className="text-slate-400 block text-[10px] font-semibold">Target Location</span>
                <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                  {selectedCamp.location}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <span className="font-bold text-slate-900 uppercase tracking-wider">Required Deliverables</span>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1 font-semibold">
                  {selectedCamp.reels_count} Reels
                </span>
                <span className="rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1 font-semibold">
                  {selectedCamp.stories_count} Stories
                </span>
                {selectedCamp.shoot_types.map((st) => (
                  <span key={st} className="rounded-lg bg-slate-100 text-slate-700 px-2.5 py-1 font-semibold">
                    {st.replace('_', ' ')}
                  </span>
                ))}
              </div>
            </div>

            {selectedCamp.rejection_reason && (
              <div className="rounded-xl bg-rose-50 p-3 border border-rose-200 text-xs text-rose-800 space-y-1">
                <span className="font-bold block">Previous Rejection / Revision Note:</span>
                <p>{selectedCamp.rejection_reason}</p>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
              {selectedCamp.status !== 'ACTIVE' ? (
                <button
                  type="button"
                  onClick={() => handleApprove(selectedCamp.id, selectedCamp.title)}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
                >
                  Approve & Launch Campaign
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleTogglePause(selectedCamp)}
                  className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-500"
                >
                  Pause Campaign
                </button>
              )}
              <button
                type="button"
                onClick={() => handleOpenReject(selectedCamp)}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
              >
                Reject Brief
              </button>
              <button
                type="button"
                onClick={() => setSelectedCamp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Rejection Dialog */}
      {rejectModalCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="h-10 w-10 rounded-xl bg-rose-100 flex items-center justify-center">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Reject / Request Campaign Changes</h3>
                <p className="text-xs text-slate-500">Prevents public discovery until publisher revises</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Record a clear reason for rejecting <strong>{rejectModalCamp.title}</strong>. This feedback will be sent directly to the publisher.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Moderation Rejection Reason (Mandatory)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-rose-600 focus:outline-none"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalCamp(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 shadow-md shadow-rose-600/30"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
