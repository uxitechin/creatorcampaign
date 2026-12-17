import { BrandMark } from '@promo/shared-ui';

export default function PublicLoading() {
  return (
    <div
      className="mx-auto flex min-h-[60vh] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center"
      aria-busy="true"
      aria-label="Loading CREATORS CAMPAIGN"
    >
      <div className="clay-card px-8 py-7 flex flex-col items-center gap-3 animate-pulse">
        <BrandMark size="lg" variant="full" />
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
          Loading Campaigns...
        </p>
      </div>
    </div>
  );
}
