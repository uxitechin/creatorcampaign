import React from 'react';
import { fetchAdminReportsPageData } from '@/lib/admin-queries';
import { formatCurrency } from '@promo/shared-ui';
import { BarChart3, TrendingUp } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const { campaigns, applications, categories, connected } = await fetchAdminReportsPageData();
  const accepted = applications.filter((a) => a.status === 'ACCEPTED');
  const committedVolume = accepted.reduce((sum, a) => sum + (a.expectedCharges ?? a.campaignBudget), 0);
  const acceptanceRate =
    applications.length > 0
      ? Math.round((accepted.length / applications.length) * 100)
      : 0;
  const maxCategoryCount = Math.max(1, ...categories.map((c) => c.campaignCount));

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Reports &amp; Analytics</h1>
        <p className="mt-1 text-xs font-medium text-slate-600">
          {connected
            ? 'Live marketplace telemetry synchronized from Supabase PostgreSQL.'
            : 'Marketplace metrics computed from preview records.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="neu-card p-6 space-y-1.5">
          <span className="text-xs font-bold text-slate-500 uppercase">Committed Campaign Spend</span>
          <div className="text-3xl font-extrabold text-emerald-700">{formatCurrency(committedVolume)}</div>
          <p className="text-[11px] text-slate-600">Across {accepted.length} accepted creator deals</p>
        </div>

        <div className="neu-card p-6 space-y-1.5">
          <span className="text-xs font-bold text-slate-500 uppercase">Acceptance Rate</span>
          <div className="text-3xl font-extrabold text-indigo-700">{acceptanceRate}%</div>
          <p className="text-[11px] text-slate-600">{applications.length} total applications reviewed</p>
        </div>

        <div className="neu-card p-6 space-y-1.5">
          <span className="text-xs font-bold text-slate-500 uppercase">Active Categories</span>
          <div className="text-3xl font-extrabold text-slate-900">
            {categories.filter((c) => c.isActive).length}
          </div>
          <p className="text-[11px] text-slate-600">{campaigns.length} campaigns indexed</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="neu-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <BarChart3 className="h-4 w-4 text-indigo-700" /> Campaigns by Category
          </div>
          <div className="space-y-3 text-xs">
            {categories.map((cat) => (
              <div key={cat.id}>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-800">{cat.name}</span>
                  <span className="text-indigo-700">{cat.campaignCount} briefs</span>
                </div>
                <div className="neu-inset h-3 p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${Math.min(100, Math.round((cat.campaignCount / maxCategoryCount) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="neu-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <TrendingUp className="h-4 w-4 text-emerald-700" /> Promotion Type Mix
          </div>
          <div className="space-y-4 pt-2 text-xs">
            {(['PAID', 'HYBRID', 'BARTER'] as const).map((type) => {
              const count = campaigns.filter((c) => c.promotionType === type).length;
              const pct = campaigns.length > 0 ? Math.round((count / campaigns.length) * 100) : 0;
              return (
                <div key={type} className="neu-card p-4 flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-slate-900">{type}</div>
                    <div className="text-[11px] text-slate-600">{count} campaigns</div>
                  </div>
                  <div className="text-lg font-extrabold text-indigo-700">{pct}%</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
