'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CampaignCategory, PlatformSettings } from '@promo/shared-types';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal } from '@promo/shared-ui';
import { Plus, Save, Settings } from 'lucide-react';
import { toast } from 'sonner';

export function AdminSettingsClient({
  initialSettings,
  initialCategories,
}: {
  initialSettings: PlatformSettings;
  initialCategories: CampaignCategory[];
}) {
  const router = useRouter();
  const [platformName, setPlatformName] = useState(initialSettings.platformName);
  const [requireApproval, setRequireApproval] = useState(initialSettings.requireCampaignApproval);
  const [allowRegistration, setAllowRegistration] = useState(initialSettings.allowOwnerRegistration);
  const [maintenanceMode, setMaintenanceMode] = useState(initialSettings.maintenanceMode);
  const [minCampaignBudget, setMinCampaignBudget] = useState(initialSettings.minCampaignBudget);
  const [supportEmail, setSupportEmail] = useState(initialSettings.supportEmail);
  const [addedCategories, setAddedCategories] = useState<CampaignCategory[]>([]);
  const [activeOverrides, setActiveOverrides] = useState<Record<string, boolean>>({});
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [noticeAction, setNoticeAction] = useState<string | null>(null);
  const supabaseConnected = isSupabaseConfigured();

  const categories = useMemo(() => {
    const merged = [...initialCategories];
    for (const extra of addedCategories) {
      if (!merged.some((c) => c.id === extra.id)) merged.push(extra);
    }
    return merged.map((c) => ({
      ...c,
      isActive: activeOverrides[c.id] ?? c.isActive,
    }));
  }, [initialCategories, addedCategories, activeOverrides]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseConnected) {
      setNoticeAction('Save Platform Settings');
      toast.info('Platform settings persistence requires live Supabase backend.');
      return;
    }

    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platformName,
          requireCampaignApproval: requireApproval,
          allowOwnerRegistration: allowRegistration,
          maintenanceMode,
          minCampaignBudget: Number(minCampaignBudget),
          supportEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not update platform settings.');
        return;
      }
      toast.success('Platform settings saved.');
      router.refresh();
    } catch {
      toast.error('Network error while saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    const description = newCategoryDesc.trim() || `${name} creator promotions and sponsored brand partnerships.`;
    if (!name) {
      toast.error('Enter a category name.');
      return;
    }
    if (!supabaseConnected) {
      setNoticeAction(`Add Category "${name}"`);
      return;
    }

    setAddingCat(true);
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error || 'Could not add category.');
        return;
      }
      toast.success(`Category "${name}" added.`);
      setAddedCategories((prev) => [...prev, data.category]);
      setNewCategoryName('');
      setNewCategoryDesc('');
      router.refresh();
    } catch {
      toast.error('Network error while adding category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleToggleCategory = async (cat: CampaignCategory) => {
    if (!supabaseConnected) {
      setNoticeAction(`Toggle Category "${cat.name}"`);
      return;
    }
    try {
      const nextActive = !cat.isActive;
      const res = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cat.id, isActive: nextActive }),
      });
      if (!res.ok) {
        toast.error('Could not update category.');
        return;
      }
      setActiveOverrides((prev) => ({ ...prev, [cat.id]: nextActive }));
      toast.success(`${cat.name} marked ${nextActive ? 'Active' : 'Disabled'}.`);
      router.refresh();
    } catch {
      toast.error('Network error while updating category.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600/15 text-indigo-700">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Platform Settings &amp; Categories</h1>
            <p className="text-xs font-medium text-slate-600">
              Configure marketplace governance switches and manage promotion categories.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Platform Name</label>
              <input
                type="text"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="neu-inset w-full px-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="neu-inset w-full px-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Min Campaign Budget (₹)</label>
              <input
                type="number"
                min={0}
                value={minCampaignBudget}
                onChange={(e) => setMinCampaignBudget(Number(e.target.value))}
                className="neu-inset w-full px-4 py-2.5 text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 text-xs font-bold text-slate-800">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={requireApproval}
                onChange={(e) => setRequireApproval(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Require Admin approval before campaigns publish publicly</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={allowRegistration}
                onChange={(e) => setAllowRegistration(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Allow new Business Owner registrations</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>Enable platform maintenance notice</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="neu-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>

      {/* Category Management */}
      <div className="neu-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Manage Categories</h2>
            <p className="text-xs text-slate-600">Active promotion categories available across portals.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name..."
              className="neu-inset px-4 py-2 text-xs font-semibold text-slate-900 focus:outline-none"
            />
            <input
              type="text"
              value={newCategoryDesc}
              onChange={(e) => setNewCategoryDesc(e.target.value)}
              placeholder="Short description..."
              className="neu-inset px-4 py-2 text-xs font-semibold text-slate-900 focus:outline-none"
            />
            <button
              type="button"
              disabled={addingCat}
              onClick={handleAddCategory}
              className="neu-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs shrink-0 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" /> {addingCat ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="neu-card p-4 flex items-start justify-between gap-3 text-xs">
              <div>
                <div className="font-extrabold text-slate-900">{cat.name}</div>
                <div className="text-[11px] text-slate-600 mt-1">{cat.description}</div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleCategory(cat)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                  cat.isActive
                    ? 'bg-emerald-500/15 text-emerald-800'
                    : 'bg-slate-300/70 text-slate-700'
                }`}
              >
                {cat.isActive ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <DisconnectedNoticeModal
        open={Boolean(noticeAction)}
        onClose={() => setNoticeAction(null)}
        actionLabel={noticeAction || undefined}
        variant="neu"
      />
    </div>
  );
}
