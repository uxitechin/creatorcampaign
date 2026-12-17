import { BrandMark } from '@promo/shared-ui';

export default function OwnerDashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading owner dashboard">
      <div className="clay-panel p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandMark size="md" variant="compact" />
          <div className="space-y-3">
            <div className="h-5 w-36 rounded-full bg-[#EFE0D3]" />
            <div className="h-8 w-64 rounded-xl bg-[#EFE0D3]" />
            <div className="h-4 w-80 max-w-full rounded-lg bg-[#F5EAE1]" />
          </div>
        </div>
        <div className="h-11 w-44 rounded-full bg-[#EFE0D3]" />
      </div>

      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="clay-card p-5 space-y-3">
            <div className="h-4 w-28 rounded bg-[#EFE0D3]" />
            <div className="h-8 w-16 rounded-lg bg-[#E7D4C3]" />
            <div className="h-3 w-24 rounded bg-[#F5EAE1]" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="clay-panel p-6 lg:col-span-2 h-64 bg-[#FAF2EA]/60" />
        <div className="clay-panel p-6 h-64 bg-[#FAF2EA]/60" />
      </div>
    </div>
  );
}
