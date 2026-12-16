'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  PlusCircle,
  Copy,
  PauseCircle,
  PlayCircle,
  XCircle,
  ExternalLink,
  Users,
  Calendar,
  DollarSign,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { CampaignStatus } from '@/types';

export default function PublisherCampaignsPage() {
  const { campaigns, publisherProfile, updateCampaignStatus, duplicateCampaign, applications } = useApp();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);

  const filtered = myCampaigns.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    return true;
  });

  const handleDuplicate = async (id: string) => {
    const newId = await duplicateCampaign(id);
    if (newId) {
      toast.success('Campaign duplicated as Draft.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Campaign Management</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">My Promotional Campaigns</h1>
          <p className="mt-1 text-xs text-slate-500">
            Monitor active campaigns, review applicants, pause, resume, duplicate, or close listings.
          </p>
        </div>

        <Link
          href="/publisher/campaigns/new"
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700 transition-colors w-fit"
        >
          <PlusCircle className="h-4 w-4" /> Create Campaign
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        {['ALL', 'ACTIVE', 'DRAFT', 'PAUSED', 'CLOSED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-4 py-2 transition-all ${
              statusFilter === st
                ? 'bg-slate-900 text-white font-bold'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? `All Campaigns (${myCampaigns.length})` : st}
          </button>
        ))}
      </div>

      {/* Campaigns Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Campaign Title</th>
                <th className="py-3.5 px-4 font-semibold">Platform & Type</th>
                <th className="py-3.5 px-4 font-semibold">Applicants</th>
                <th className="py-3.5 px-4 font-semibold">Budget</th>
                <th className="py-3.5 px-4 font-semibold">Deadline</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((camp) => {
                const appCount = applications.filter((a) => a.campaign_id === camp.id).length;
                return (
                  <tr key={camp.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="font-bold text-slate-900 truncate">{camp.title}</div>
                      <div className="text-[11px] text-slate-400">By {camp.brand_name}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {camp.platform} &bull; {camp.campaign_type}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/publisher/applications?campaignId=${camp.id}`}
                        className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                      >
                        <Users className="h-3.5 w-3.5" /> {appCount} Applicants
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-600">
                      ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {new Date(camp.application_deadline).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          camp.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : camp.status === 'PAUSED'
                            ? 'bg-amber-50 text-amber-700'
                            : camp.status === 'DRAFT'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {camp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/campaigns/${camp.id}`}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          title="View public page"
                        >
                          View
                        </Link>

                        <button
                          onClick={() => handleDuplicate(camp.id)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          title="Duplicate campaign"
                        >
                          <Copy className="h-3 w-3" />
                        </button>

                        {camp.status === 'ACTIVE' ? (
                          <button
                            onClick={() => {
                              updateCampaignStatus(camp.id, 'PAUSED');
                              toast.warning('Campaign paused.');
                            }}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                          >
                            Pause
                          </button>
                        ) : camp.status === 'PAUSED' ? (
                          <button
                            onClick={() => {
                              updateCampaignStatus(camp.id, 'ACTIVE');
                              toast.success('Campaign resumed.');
                            }}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Resume
                          </button>
                        ) : null}

                        {camp.status !== 'CLOSED' && (
                          <button
                            onClick={() => {
                              if (confirm('Close this campaign? New applications will be disabled.')) {
                                updateCampaignStatus(camp.id, 'CLOSED');
                                toast.info('Campaign closed.');
                              }
                            }}
                            className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Close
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
    </div>
  );
}
