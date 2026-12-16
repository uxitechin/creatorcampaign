'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  TrendingUp,
  History,
  Clock,
  PlusCircle,
  ExternalLink,
  Trash2,
  CheckCircle2,
  Camera,
  Video,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

export default function SocialAccountsPage() {
  const {
    creatorProfile,
    followerHistory,
    updateFollowerCount,
    addSocialAccount,
    removeSocialAccount,
  } = useApp();

  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'INSTAGRAM' | 'YOUTUBE'>('INSTAGRAM');
  const [newFollowers, setNewFollowers] = useState<number>(12500);
  const [newReach, setNewReach] = useState<number>(52000);

  // Add Account Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addPlatform, setAddPlatform] = useState<'INSTAGRAM' | 'YOUTUBE'>('INSTAGRAM');
  const [handle, setHandle] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [initialFollowers, setInitialFollowers] = useState<number>(5000);
  const [initialReach, setInitialReach] = useState<number>(20000);

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFollowerCount(selectedPlatform, Number(newFollowers), Number(newReach));
    toast.success(`Updated ${selectedPlatform} statistics. Historical record preserved.`);
    setShowUpdateModal(false);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handle || !profileUrl) {
      toast.error('Please provide account handle and profile link.');
      return;
    }
    addSocialAccount(addPlatform, handle, profileUrl, Number(initialFollowers), Number(initialReach));
    toast.success(`${addPlatform} account added!`);
    setShowAddModal(false);
    setHandle('');
    setProfileUrl('');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Accounts & Analytics</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Social Media Accounts</h1>
          <p className="mt-1 text-xs text-slate-500">
            Maintain your reported social reach. All follower updates append to an auditable historical log (Req #7).
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors w-fit"
        >
          <PlusCircle className="h-4 w-4" /> Add Social Account
        </button>
      </div>

      {/* Social Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(creatorProfile.social_accounts || []).length === 0 ? (
          <div className="col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Camera className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No social media accounts added yet</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Add your Instagram or YouTube handle to make yourself eligible for campaigns.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
            >
              Add First Account
            </button>
          </div>
        ) : (
          (creatorProfile.social_accounts || []).map((acc) => {
            const isInsta = acc.platform === 'INSTAGRAM';
            const count = isInsta ? acc.current_followers : acc.current_subscribers;

            return (
              <div key={acc.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                          isInsta ? 'bg-pink-50 text-pink-600' : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {isInsta ? <Camera className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-slate-900">{acc.platform}</h3>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            Creator-Reported
                          </span>
                        </div>
                        <a
                          href={acc.profile_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-emerald-600 hover:underline flex items-center gap-1 mt-0.5"
                        >
                          {acc.handle} <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          if (acc.platform === 'INSTAGRAM' || acc.platform === 'YOUTUBE') {
                            setSelectedPlatform(acc.platform);
                          }
                          setNewFollowers(count);
                          setNewReach(acc.avg_reach);
                          setShowUpdateModal(true);
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Update Stats
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Remove ${acc.platform} (${acc.handle})?`)) {
                            removeSocialAccount(acc.id);
                            toast.success('Account removed.');
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-[11px] text-slate-400">
                        {isInsta ? 'Reported Followers' : 'Reported Subscribers'}
                      </span>
                      <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{count.toLocaleString()}</div>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Avg Monthly Reach</span>
                      <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                        {acc.avg_reach.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Last updated: {new Date(acc.last_updated_at).toLocaleDateString()}
                  </span>
                  <span className="text-emerald-600 font-semibold flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Snapshot Ready
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Follower History Growth Log (Req #7 Table) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Historical Follower Growth Timeline</h3>
          </div>
          <span className="text-xs text-slate-400">{followerHistory.length} Recorded Audits</span>
        </div>
        <p className="text-xs text-slate-500">
          Every time you update your statistics, a timestamped record is preserved permanently. Campaign applications freeze these numbers into an immutable snapshot at application time.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400">
                <th className="pb-3 font-semibold">Date & Timestamp</th>
                <th className="pb-3 font-semibold">Reported Followers / Subscribers</th>
                <th className="pb-3 font-semibold">Estimated Monthly Reach</th>
                <th className="pb-3 font-semibold text-right">Audit Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {followerHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-3 text-slate-600">
                    {new Date(item.recorded_at).toLocaleDateString()} at{' '}
                    {new Date(item.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-3 font-bold text-slate-900">
                    {(item.follower_count || item.subscriber_count).toLocaleString()}
                  </td>
                  <td className="py-3 text-slate-600">{item.reach_count.toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                      <CheckCircle2 className="h-3 w-3" /> Immutable Record
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Update Follower Count Modal (Req #7) */}
      {showUpdateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600" /> Update {selectedPlatform} Statistics
              </h3>
              <button
                onClick={() => setShowUpdateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Reported {selectedPlatform === 'INSTAGRAM' ? 'Follower Count' : 'Subscriber Count'} *
                </label>
                <input
                  type="number"
                  value={newFollowers}
                  onChange={(e) => setNewFollowers(Number(e.target.value))}
                  required
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Average Monthly Reach / Video Views *
                </label>
                <input
                  type="number"
                  value={newReach}
                  onChange={(e) => setNewReach(Number(e.target.value))}
                  required
                  min={0}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-emerald-50/70 p-3 text-[11px] text-emerald-800">
                <strong>Historical Guarantee:</strong> Your previous numbers will not be overwritten. A new entry with today&apos;s timestamp will be recorded in your history.
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700"
                >
                  Save & Record History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Social Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add Social Media Account</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Platform</label>
                <select
                  value={addPlatform}
                  onChange={(e) => setAddPlatform(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                >
                  <option value="INSTAGRAM">Instagram</option>
                  <option value="YOUTUBE">YouTube</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username / Handle *</label>
                <input
                  type="text"
                  placeholder="@yourhandle or ChannelName"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Link / URL *</label>
                <input
                  type="url"
                  placeholder="https://instagram.com/yourhandle"
                  value={profileUrl}
                  onChange={(e) => setProfileUrl(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Current Followers *</label>
                  <input
                    type="number"
                    value={initialFollowers}
                    onChange={(e) => setInitialFollowers(Number(e.target.value))}
                    required
                    min={0}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Avg Reach *</label>
                  <input
                    type="number"
                    value={initialReach}
                    onChange={(e) => setInitialReach(Number(e.target.value))}
                    required
                    min={0}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700"
                >
                  Add Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
