import { BrandMark } from '@promo/shared-ui';

export default function AdminDashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading governance dashboard">
      <div className="neu-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandMark size="md" variant="compact" />
          <div className="space-y-3">
            <div className="h-5 w-40 rounded-full bg-slate-300/70" />
            <div className="h-8 w-72 rounded-xl bg-slate-300/70" />
            <div className="h-4 w-96 max-w-full rounded-lg bg-slate-300/50" />
          </div>
        </div>
        <div className="h-11 w-44 rounded-xl bg-slate-300/70" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="neu-card p-5 space-y-3">
            <div className="h-4 w-28 rounded bg-slate-300/60" />
            <div className="h-8 w-16 rounded-lg bg-slate-300/70" />
            <div className="h-3 w-24 rounded bg-slate-300/50" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, panel) => (
          <div key={panel} className="neu-surface p-6 space-y-4">
            <div className="h-5 w-48 rounded bg-slate-300/70" />
            {Array.from({ length: 3 }).map((__, row) => (
              <div key={row} className="neu-card p-4 h-16 bg-slate-200/40" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
