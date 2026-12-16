'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Settings,
  Building2,
  Bell,
  Shield,
  KeyRound,
  CheckCircle2,
  Save,
  Globe,
  Mail,
  Phone,
  MapPin,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';

export default function PublisherSettingsPage() {
  const { publisherProfile, currentUser, updatePublisherProfile } = useApp();

  const [formData, setFormData] = useState({
    organization_name: publisherProfile.organization_name || '',
    website_url: publisherProfile.website_url || '',
    phone: publisherProfile.phone || currentUser.phone || '+91 98111 22233',
    city: publisherProfile.city || 'Hyderabad',
    state: publisherProfile.state || 'Telangana',
    country: publisherProfile.country || 'India',
    description: publisherProfile.description || 'Regional influencer marketing and brand campaign coordination.',
    industry: publisherProfile.industry || 'Media & Influencer Marketing',
    services: publisherProfile.services || 'Creator Scouting, Campaign Execution, ROI Reporting',
    represented_brands: publisherProfile.represented_brands || 'FreshRoot Organics, NovaTech, Sri Valli Silks',
  });

  const [notificationPreferences, setNotificationPreferences] = useState({
    emailOnApplicant: true,
    dailyDigest: true,
    whatsappAlerts: true,
    hidePhoneUntilShortlisted: true,
  });

  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirmPass: '',
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updatePublisherProfile(formData);
    toast.success('Organization profile and settings updated successfully!');
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwords.current || !passwords.newPass) {
      toast.error('Please enter current and new passwords.');
      return;
    }
    if (passwords.newPass !== passwords.confirmPass) {
      toast.error('New passwords do not match.');
      return;
    }
    toast.success('Password updated successfully!');
    setPasswords({ current: '', newPass: '', confirmPass: '' });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
            <Settings className="h-3.5 w-3.5 text-indigo-300" /> Account & Workspace Config
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Organization Settings</h1>
          <p className="mt-1 text-xs text-indigo-200">
            Configure your publisher profile, privacy settings, notification rules, and business details.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-left md:text-right shrink-0">
          <span className="text-[10px] uppercase font-bold text-indigo-200 block">Workspace Role</span>
          <span className="text-sm font-extrabold text-white block mt-0.5">
            {publisherProfile.publisher_type === 'BRAND'
              ? 'Brand Publisher'
              : publisherProfile.publisher_type === 'AGENCY'
              ? 'Marketing Agency'
              : 'Independent Coordinator'}
          </span>
          <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-0.5 md:justify-end">
            <CheckCircle2 className="h-3 w-3" /> Verified Publisher Account
          </span>
        </div>
      </div>

      {/* Main Settings Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Organization Details Card */}
          <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Organization & Business Details</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Organization Name
                </label>
                <input
                  type="text"
                  value={formData.organization_name}
                  onChange={(e) => setFormData({ ...formData, organization_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Website
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="url"
                    value={formData.website_url}
                    onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                    placeholder="https://yourbrand.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone (WhatsApp Coordination)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City & State
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={`${formData.city}, ${formData.state}`}
                    onChange={(e) => {
                      const [c, s] = e.target.value.split(',');
                      setFormData({ ...formData, city: c?.trim() || '', state: s?.trim() || '' });
                    }}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Role specific inputs */}
            {publisherProfile.publisher_type === 'BRAND' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
                <input
                  type="text"
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Services Offered</label>
                  <input
                    type="text"
                    value={formData.services}
                    onChange={(e) => setFormData({ ...formData, services: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Represented Brands</label>
                  <input
                    type="text"
                    value={formData.represented_brands}
                    onChange={(e) => setFormData({ ...formData, represented_brands: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Organization Description & Campaign Focus
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 hover:bg-indigo-500 transition-colors"
              >
                <Save className="h-4 w-4" /> Save Organization Settings
              </button>
            </div>
          </form>

          {/* Password Security Card */}
          <form onSubmit={handlePasswordChange} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <KeyRound className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Account Security & Password</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={passwords.newPass}
                  onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={passwords.confirmPass}
                  onChange={(e) => setPasswords({ ...passwords, confirmPass: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>

        {/* Sidebar: Preferences & Privacy Rules */}
        <div className="space-y-6">
          {/* Notification Rules */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Bell className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Alert Preferences
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationPreferences.emailOnApplicant}
                  onChange={(e) =>
                    setNotificationPreferences({ ...notificationPreferences, emailOnApplicant: e.target.checked })
                  }
                  className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-600">Email alerts immediately when a creator applies</span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationPreferences.dailyDigest}
                  onChange={(e) =>
                    setNotificationPreferences({ ...notificationPreferences, dailyDigest: e.target.checked })
                  }
                  className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-600">Daily morning applicant digest email</span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationPreferences.whatsappAlerts}
                  onChange={(e) =>
                    setNotificationPreferences({ ...notificationPreferences, whatsappAlerts: e.target.checked })
                  }
                  className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-600">WhatsApp alerts for deal acceptance</span>
              </label>
            </div>
          </div>

          {/* Privacy & Anti-Spam Gate */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Shield className="h-4 w-4 text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Privacy Governance
              </h3>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={notificationPreferences.hidePhoneUntilShortlisted}
                onChange={(e) =>
                  setNotificationPreferences({
                    ...notificationPreferences,
                    hidePhoneUntilShortlisted: e.target.checked,
                  })
                }
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-600 leading-relaxed">
                Protect private phone number and only disclose direct contact credentials to shortlisted or selected creators.
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
