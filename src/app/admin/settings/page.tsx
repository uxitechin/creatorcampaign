'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  Settings,
  Shield,
  Save,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Sliders,
  Users,
  Megaphone,
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminSettingsPage() {
  const { platformSettings, updatePlatformSettings } = useApp();

  const [formData, setFormData] = useState({
    platform_name: platformSettings.platform_name,
    campaign_moderation_enabled: platformSettings.campaign_moderation_enabled,
    allow_creator_registration: platformSettings.allow_creator_registration,
    allow_publisher_registration: platformSettings.allow_publisher_registration,
    default_campaign_visibility: platformSettings.default_campaign_visibility,
    min_payout_amount: platformSettings.min_payout_amount,
    maintenance_mode: platformSettings.maintenance_mode,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings(formData);
    toast.success('Platform governance settings updated and logged to audit trail.');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
            <Settings className="h-3.5 w-3.5 text-purple-300" /> Platform Governance Configuration
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Platform Operations & Security</h1>
          <p className="mt-1 text-xs text-purple-200 max-w-2xl leading-relaxed">
            Configure system-wide parameters, enforce campaign moderation gates, manage registration availability, and control payout thresholds.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Platform Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Globe className="h-5 w-5 text-purple-700" /> General Platform Identity
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform Brand Name</label>
              <input
                type="text"
                value={formData.platform_name}
                onChange={(e) => setFormData({ ...formData, platform_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-purple-600 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Minimum Creator Payout Honorarium (₹)
              </label>
              <input
                type="number"
                value={formData.min_payout_amount}
                onChange={(e) => setFormData({ ...formData, min_payout_amount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:border-purple-600 focus:outline-none"
                min={500}
                step={100}
              />
            </div>
          </div>
        </div>

        {/* Campaign Moderation Gate */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-purple-700" /> Campaign Governance & Moderation
          </h2>

          <div className="space-y-4 text-xs">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.campaign_moderation_enabled}
                onChange={(e) => setFormData({ ...formData, campaign_moderation_enabled: e.target.checked })}
                className="mt-1 rounded text-purple-700 focus:ring-purple-600 h-4 w-4"
              />
              <div>
                <span className="font-bold text-slate-900 block">
                  Mandatory Super Admin Campaign Approval
                </span>
                <span className="text-slate-500 leading-relaxed block mt-0.5">
                  When enabled, all newly published campaigns by Brands, Agencies, or Middlemen enter the Super Admin Moderation Queue and require review before becoming visible in Creator Explore.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* User Registration Gates */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-5 w-5 text-purple-700" /> Platform Registration Access
          </h2>

          <div className="space-y-3 text-xs">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.allow_creator_registration}
                onChange={(e) => setFormData({ ...formData, allow_creator_registration: e.target.checked })}
                className="rounded text-purple-700 focus:ring-purple-600 h-4 w-4"
              />
              <span className="font-semibold text-slate-800">
                Allow Open Creator Registration (Self-Sign-Up)
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.allow_publisher_registration}
                onChange={(e) => setFormData({ ...formData, allow_publisher_registration: e.target.checked })}
                className="rounded text-purple-700 focus:ring-purple-600 h-4 w-4"
              />
              <span className="font-semibold text-slate-800">
                Allow Open Publisher Onboarding (Brands, Marketing Agencies, Middlemen)
              </span>
            </label>
          </div>
        </div>

        {/* Save Controls */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-purple-700 px-6 py-3 text-xs font-bold text-white shadow-md shadow-purple-700/30 hover:bg-purple-600 transition-colors"
          >
            <Save className="h-4 w-4" /> Save Governance Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
