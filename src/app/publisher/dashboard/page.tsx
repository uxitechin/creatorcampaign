'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Megaphone,
  PlusCircle,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Filter,
  Eye,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import { ApplicationStatus } from '@/types';

export default function PublisherDashboardPage() {
  const {
    publisherProfile,
    campaigns,
    applications,
    updateApplicationStatus,
    updateCampaignStatus,
  } = useApp();

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Active publisher's campaigns
  const myCampaigns = campaigns.filter((c) => c.publisher_id === publisherProfile.id);

  // Applications for publisher's campaigns
  const publisherApplications = applications.filter((app) =>
    myCampaigns.some((c) => c.id === app.campaign_id)
  );

  const filteredApplications = publisherApplications.filter((app) => {
    if (selectedCampaignId !== 'ALL' && app.campaign_id !== selectedCampaignId) return false;
    if (statusFilter !== 'ALL' && app.status !== statusFilter) return false;
    return true;
  });

  const activeCount = myCampaigns.filter((c) => c.status === 'ACTIVE').length;
  const shortlistedCount = publisherApplications.filter((a) => a.status === 'SHORTLISTED').length;
  const acceptedCount = publisherApplications.filter((a) => a.status === 'ACCEPTED').length;

  const handleStatusChange = (appId: string, status: ApplicationStatus) => {
    updateApplicationStatus(appId, status);
    toast.success(`Application marked as ${status.replace('_', ' ')}!`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
            {publisherProfile.publisher_type} &bull; {publisherProfile.organization_name}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Campaign Publisher Dashboard</h1>
          <p className="mt-1 text-xs text-indigo-200">
            Publish campaigns, review applicant snapshots, shortlist creators, and coordinate next steps.
          </p>
        </div>

        <Link
          href="/publisher/campaigns/new"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Create New Campaign
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link
          href="/publisher/campaigns"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-indigo-200 transition-all group"
        >
          <span className="text-xs text-slate-400 group-hover:text-indigo-600 transition-colors">Total Campaigns</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{myCampaigns.length}</div>
        </Link>

        <Link
          href="/publisher/campaigns"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-emerald-200 transition-all group"
        >
          <span className="text-xs text-emerald-600 font-semibold">Active Campaigns</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{activeCount}</div>
        </Link>

        <Link
          href="/publisher/shortlisted"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all group"
        >
          <span className="text-xs text-indigo-600 font-semibold">Shortlisted Creators</span>
          <div className="text-2xl font-extrabold text-indigo-600 mt-1">{shortlistedCount}</div>
        </Link>

        <Link
          href="/publisher/selected"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all group"
        >
          <span className="text-xs text-emerald-600 font-semibold">Selected Deals</span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{acceptedCount}</div>
        </Link>
      </div>

      {/* Applications Pipeline Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Creator Applications Pipeline</h2>
            <p className="text-xs text-slate-500">
              Review frozen snapshots (followers, reach, quotes) submitted by creators.
            </p>
          </div>

          {/* Filter bars */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Campaigns</option>
              {myCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {filteredApplications.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs text-slate-500">No creator applications found matching your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400">
                  <th className="pb-3 font-semibold">Applicant & Handle</th>
                  <th className="pb-3 font-semibold">Campaign</th>
                  <th className="pb-3 font-semibold">Snapshot Followers</th>
                  <th className="pb-3 font-semibold">Quoted Fee</th>
                  <th className="pb-3 font-semibold">Pitch / Notes</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Action Pipeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApplications.map((app) => {
                  const camp = myCampaigns.find((c) => c.id === app.campaign_id);
                  const isShortlistedOrAccepted = app.status === 'SHORTLISTED' || app.status === 'ACCEPTED';

                  return (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="py-4">
                        <div className="font-bold text-slate-900">{app.snapshot_profile.full_name}</div>
                        <div className="text-[11px] text-indigo-600 font-medium">
                          {app.snapshot_profile.handle} &bull; {app.snapshot_profile.city || 'India'}
                        </div>
                        {/* WhatsApp contact unlock upon selection/shortlist (Req #3 & #15) */}
                        {isShortlistedOrAccepted && (
                          <div className="mt-1">
                            <a
                              href={`https://wa.me/919876543210?text=Hi%20${encodeURIComponent(
                                app.snapshot_profile.full_name
                              )},%20we%20have%20shortlisted%20you%20for%20our%20campaign`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              WhatsApp Creator
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="py-4 text-slate-600 max-w-[180px]">
                        <span className="font-semibold text-slate-800 line-clamp-1">{camp?.title}</span>
                        <span className="text-[10px] text-slate-400">{camp?.platform}</span>
                      </td>
                      <td className="py-4 font-bold text-slate-900">
                        {app.snapshot_followers.toLocaleString()}
                        <span className="block text-[10px] font-normal text-slate-400">
                          Reach: {app.snapshot_reach.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-4 font-bold text-emerald-600">
                        ₹{(app.creator_quote_price || app.snapshot_expected_price || 0).toLocaleString()}
                      </td>
                      <td className="py-4 text-slate-500 max-w-[200px]">
                        <p className="line-clamp-2 text-[11px] italic">
                          &ldquo;{app.creator_pitch || 'No pitch provided.'}&rdquo;
                        </p>
                      </td>
                      <td className="py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            app.status === 'SHORTLISTED'
                              ? 'bg-indigo-50 text-indigo-700'
                              : app.status === 'ACCEPTED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : app.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {app.status !== 'SHORTLISTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'SHORTLISTED')}
                              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Shortlist
                            </button>
                          )}
                          {app.status !== 'ACCEPTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'ACCEPTED')}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Select / Accept
                            </button>
                          )}
                          {app.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleStatusChange(app.id, 'REJECTED')}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Reject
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
        )}
      </div>

      {/* Active Campaigns Management List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-4">My Published Campaigns</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400">
                <th className="pb-3 font-semibold">Title</th>
                <th className="pb-3 font-semibold">Platform & Type</th>
                <th className="pb-3 font-semibold">Min Followers</th>
                <th className="pb-3 font-semibold">Budget Range</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myCampaigns.map((camp) => (
                <tr key={camp.id} className="hover:bg-slate-50">
                  <td className="py-3 font-bold text-slate-900">{camp.title}</td>
                  <td className="py-3 text-slate-600">
                    {camp.platform} &bull; {camp.campaign_type}
                  </td>
                  <td className="py-3 font-semibold text-slate-800">{camp.min_followers.toLocaleString()}+</td>
                  <td className="py-3 text-emerald-600 font-bold">
                    ₹{camp.budget_min.toLocaleString()} &ndash; ₹{camp.budget_max.toLocaleString()}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        camp.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {camp.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <Link
                        href={`/campaigns/${camp.id}`}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        View Public Page
                      </Link>
                      {camp.status === 'ACTIVE' ? (
                        <button
                          onClick={() => {
                            updateCampaignStatus(camp.id, 'PAUSED');
                            toast.success('Campaign paused.');
                          }}
                          className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                        >
                          Pause
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            updateCampaignStatus(camp.id, 'ACTIVE');
                            toast.success('Campaign resumed.');
                          }}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Resume
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
