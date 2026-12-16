'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BusinessOwner } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal } from '@promo/shared-ui';
import { Save, Settings } from 'lucide-react';
import { toast } from 'sonner';

export function OwnerSettingsClient({ initialOwner }: { initialOwner: BusinessOwner | null }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialOwner?.fullName || '');
  const [businessName, setBusinessName] = useState(initialOwner?.businessName || '');
  const [businessType, setBusinessType] = useState<'BRAND' | 'AGENCY' | 'COORDINATOR'>(
    initialOwner?.businessType || 'BRAND'
  );
  const [phone, setPhone] = useState(initialOwner?.phone || '');
  const [city, setCity] = useState(initialOwner?.city || '');
  const [websiteUrl, setWebsiteUrl] = useState(initialOwner?.websiteUrl || '');
  const [description, setDescription] = useState(initialOwner?.description || '');
  const [saving, setSaving] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabaseConnected = isSupabaseConfigured();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info('Profile updates require live Supabase backend.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          businessName,
          businessType,
          phone,
          city,
          websiteUrl,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not update profile settings.');
        toast.error(data.error || 'Could not update profile settings.');
        return;
      }
      toast.success('Profile settings updated.');
      router.refresh();
    } catch {
      setError('Network error while saving settings.');
      toast.error('Network error while saving settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="clay-panel p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFE6D9] text-[#D94524]">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#1F1A17]">Profile Settings</h1>
            <p className="text-xs text-[#665951]">Update your business organization profile and contact preferences.</p>
          </div>
        </div>

        {error ? (
          <div role="alert" className="mt-5 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSave} className="mt-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Owner Full Name</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Business Name</label>
              <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Business Type</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as 'BRAND' | 'AGENCY' | 'COORDINATOR')}
                className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold"
              >
                <option value="BRAND">Brand / Business</option>
                <option value="AGENCY">Marketing Agency</option>
                <option value="COORDINATOR">Campaign Coordinator</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#433A34] mb-1.5">Website URL</label>
              <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#433A34] mb-1.5">Business Overview</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="clay-input w-full px-4 py-2.5 text-sm sm:text-xs font-semibold" />
          </div>

          <div className="flex justify-end pt-3 border-t border-[#E7D9CD]">
            <button
              type="submit"
              disabled={saving}
              className="clay-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile Settings'}
            </button>
          </div>
        </form>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel="Save Owner Profile Settings"
        variant="clay"
      />
    </div>
  );
}
