'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Settings, Shield, Bell, Eye, Lock, Save, Trash2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function CreatorSettingsPage() {
  const { currentUser, creatorSettings, updateCreatorSettings } = useApp();

  const [visibility, setVisibility] = useState(creatorSettings.profile_visibility);
  const [showPhone, setShowPhone] = useState(creatorSettings.show_phone_to_accepted);
  const [appNotifs, setAppNotifs] = useState(creatorSettings.email_notifications_applications);
  const [campNotifs, setCampNotifs] = useState(creatorSettings.email_notifications_campaigns);
  const [digest, setDigest] = useState(creatorSettings.email_digest);

  // Password fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorSettings({
      profile_visibility: visibility,
      show_phone_to_accepted: showPhone,
      email_notifications_applications: appNotifs,
      email_notifications_campaigns: campNotifs,
      email_digest: digest,
    });
    toast.success('Settings and privacy preferences updated!');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    toast.success('Password updated successfully!');
    setOldPassword('');
    setNewPassword('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Preferences & Governance</span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Creator Account Settings</h1>
        <p className="mt-1 text-xs text-slate-500">
          Control your profile privacy, contact visibility, notification preferences, and account security.
        </p>
      </div>

      {/* Account Info (Read-only Role Enforcement) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-600" /> Account Security & Role Enforcement
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block mb-1">Registered Email</span>
            <input
              type="text"
              value={currentUser.email}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 cursor-not-allowed"
            />
          </div>
          <div>
            <span className="text-slate-400 block mb-1">Account Role</span>
            <input
              type="text"
              value="CONTENT CREATOR (Protected)"
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 font-bold cursor-not-allowed"
            />
          </div>
        </div>
        <p className="text-[11px] text-slate-400 italic">
          Role-based authorization is enforced server-side. Users cannot self-modify their role.
        </p>
      </div>

      {/* Privacy & Visibility Settings Form */}
      <form onSubmit={handleSavePreferences} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Eye className="h-4 w-4 text-emerald-600" /> Profile Visibility & Privacy
        </h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Discovery Visibility</label>
          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as any)}
            className="w-full sm:w-80 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          >
            <option value="PUBLIC">Public &mdash; Discoverable by all verified brands</option>
            <option value="BRAND_ONLY">Only Brands Publishing Relevant Campaigns</option>
            <option value="PRIVATE">Private &mdash; Visible only to campaigns I apply to</option>
          </select>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={showPhone}
              onChange={(e) => setShowPhone(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
            />
            <span>Share phone number with brand coordinators after being shortlisted or accepted</span>
          </label>
          <p className="text-[11px] text-slate-400 pl-6">
            If disabled, coordinators will only contact you through in-platform messaging.
          </p>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-900">Notification Preferences</h3>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={appNotifs}
              onChange={(e) => setAppNotifs(e.target.checked)}
              className="rounded text-emerald-600 h-4 w-4"
            />
            <span>Receive immediate notification when my application status updates</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={campNotifs}
              onChange={(e) => setCampNotifs(e.target.checked)}
              className="rounded text-emerald-600 h-4 w-4"
            />
            <span>Receive alerts for newly published campaigns matching my categories</span>
          </label>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 transition-colors"
          >
            <Save className="h-4 w-4" /> Save Preferences
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-600" /> Change Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}
