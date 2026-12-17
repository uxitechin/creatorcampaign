import { BrandMark } from '@promo/shared-ui';

export default function OwnerLoading() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center"
      aria-busy="true"
      aria-label="Loading CREATORS CAMPAIGN Owner Portal"
    >
      <div className="clay-card px-8 py-7 flex flex-col items-center gap-3 animate-pulse">
        <BrandMark size="lg" variant="full" />
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D94524]">
          Loading Owner Workspace...
        </p>
      </div>
    </div>
  );
}
