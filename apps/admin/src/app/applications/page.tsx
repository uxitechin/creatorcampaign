import React from 'react';
import { fetchAdminApplicationsPageData } from '@/lib/admin-queries';
import { formatCompactNumber, formatCurrency, formatShortDate } from '@promo/shared-ui';

export const dynamic = 'force-dynamic';

export default async function AdminApplicationsPage() {
  const applications = await fetchAdminApplicationsPageData();

  return (
    <div className="space-y-6">
      <div className="neu-surface p-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Influencer Applications</h1>
        <p className="mt-1 text-xs font-medium text-slate-600">
          Platform-wide monitoring of direct creator submissions across all campaigns.
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="neu-surface p-10 text-center text-xs font-semibold text-slate-600">
          No creator applications have been submitted yet.
        </div>
      ) : (
        <div className="neu-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300/70 text-slate-600">
                  <th className="py-3.5 px-4 font-extrabold">Influencer</th>
                  <th className="py-3.5 px-4 font-extrabold">Campaign &amp; Owner</th>
                  <th className="py-3.5 px-4 font-extrabold">Social Reach</th>
                  <th className="py-3.5 px-4 font-extrabold">Expected Fee</th>
                  <th className="py-3.5 px-4 font-extrabold">Submitted</th>
                  <th className="py-3.5 px-4 font-extrabold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/50">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-white/35">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900">{app.fullName}</div>
                      <div className="text-[11px] text-slate-600">{app.email} · {app.location}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{app.campaignTitle}</div>
                      <div className="text-[11px] text-slate-600">{app.businessName}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      IG {formatCompactNumber(app.instagramFollowers)} · YT {formatCompactNumber(app.youtubeSubscribers)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                      {formatCurrency(app.expectedCharges ?? app.campaignBudget)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{formatShortDate(app.submittedAt)}</td>
                    <td className="py-3.5 px-4">
                      <span className="rounded-full bg-indigo-600/10 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800">
                        {app.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
