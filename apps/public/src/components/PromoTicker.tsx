import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Layers,
  MapPin,
  Users,
  Video,
  Wallet,
} from 'lucide-react';

const MARQUEE_FEATURES = [
  { label: 'Discover Brand Collaborations', icon: Briefcase },
  { label: 'Instagram & YouTube Promotions', icon: Video },
  { label: 'Paid, Barter & Hybrid Campaigns', icon: Layers },
  { label: 'No Influencer Registration Required', icon: CheckCircle2 },
  { label: 'Fixed & Negotiable Budgets', icon: Wallet },
  { label: 'Direct Business Connections', icon: Users },
  { label: 'Simple Application Process', icon: FileCheck2 },
  { label: 'Discover Local Opportunities', icon: MapPin },
];

function MarqueePillGroup({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="cs-marquee-group" aria-hidden={hidden || undefined}>
      {MARQUEE_FEATURES.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={`${hidden ? 'clone-' : ''}${item.label}`}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/85 bg-gradient-to-br from-[#FFFDFB] to-[#F7ECE3] px-4 py-2 text-xs font-extrabold text-[#221C19] shadow-[5px_5px_12px_rgba(176,146,126,0.16),-3px_-3px_10px_rgba(255,255,255,0.9)]"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFE6D9] text-[#E04C2B]">
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Seamless infinite horizontal marquee highlighting CREATORS CAMPAIGN platform features.
 */
export function PromoTicker() {
  return (
    <section
      aria-label="CREATORS CAMPAIGN platform highlights"
      className="border-y border-white/75 bg-[#F2E6DC] py-3 overflow-hidden"
    >
      <div className="cs-marquee-track">
        <MarqueePillGroup />
        <MarqueePillGroup hidden />
      </div>
    </section>
  );
}
