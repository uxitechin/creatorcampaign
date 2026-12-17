import React from 'react';
import type { PromotionType, SocialPlatform } from '@promo/shared-types';
import { formatPromotionLabel } from '@promo/shared-ui';
import { Camera, Coffee, Cpu, HeartPulse, MapPin, ShoppingBag } from 'lucide-react';

interface CampaignBannerProps {
  category: string;
  platform: SocialPlatform;
  promotionType: PromotionType;
  customPromotionType?: string | null;
  location: string;
  compact?: boolean;
}

function getCategoryVisual(category: string) {
  const lower = category.toLowerCase();
  if (lower.includes('food') || lower.includes('cafe')) {
    return {
      bg: 'from-[#FFE5D6] via-[#FFD2BC] to-[#FFC3A6]',
      accent: 'bg-[#FF6B4A]',
      label: 'Food & Hospitality',
      Icon: Coffee,
    };
  }
  if (lower.includes('fashion') || lower.includes('beauty')) {
    return {
      bg: 'from-[#FFECE5] via-[#FFD9CC] to-[#FFE4D6]',
      accent: 'bg-[#E85234]',
      label: 'Fashion & Beauty',
      Icon: ShoppingBag,
    };
  }
  if (lower.includes('tech') || lower.includes('gadget')) {
    return {
      bg: 'from-[#FFF1E3] via-[#FFE0C4] to-[#FFD2AD]',
      accent: 'bg-[#D95B26]',
      label: 'Tech & Gadgets',
      Icon: Cpu,
    };
  }
  if (lower.includes('fitness') || lower.includes('wellness')) {
    return {
      bg: 'from-[#FFE8DC] via-[#FFD8C4] to-[#FFCDB2]',
      accent: 'bg-[#E55B3C]',
      label: 'Fitness & Wellness',
      Icon: HeartPulse,
    };
  }
  if (lower.includes('travel')) {
    return {
      bg: 'from-[#FFF0E6] via-[#FFDCC8] to-[#FFCCB0]',
      accent: 'bg-[#FF6B4A]',
      label: 'Travel & Stays',
      Icon: MapPin,
    };
  }
  return {
    bg: 'from-[#FFEBE1] via-[#FFD9C7] to-[#FFCBB2]',
    accent: 'bg-[#FF6B4A]',
    label: 'Creator Lifestyle',
    Icon: Camera,
  };
}

export function CampaignBanner({
  category,
  platform,
  promotionType,
  customPromotionType,
  location,
  compact = false,
}: CampaignBannerProps) {
  const visual = getCategoryVisual(category);
  const Icon = visual.Icon;

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] bg-gradient-to-br ${visual.bg} border border-white/80 shadow-[inset_2px_2px_6px_rgba(255,255,255,0.75)] ${
        compact ? 'h-32 p-4' : 'h-44 sm:h-48 p-6'
      }`}
    >
      {/* Subtle geometric clay circles */}
      <div
        aria-hidden="true"
        className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/35"
      />
      <div
        aria-hidden="true"
        className="absolute right-8 -bottom-8 h-20 w-20 rounded-full bg-[#FF6B4A]/15"
      />

      <div className="relative flex h-full flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-[#1F1A17] shadow-2xs">
            <span className={`h-2 w-2 rounded-full ${visual.accent}`} />
            {platform === 'BOTH' ? 'IG + YouTube' : platform}
          </span>
          <span className="rounded-full bg-[#1F1A17]/85 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
            {formatPromotionLabel(promotionType, customPromotionType)}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div>
            <span className="block text-[11px] font-bold text-[#6E4939]">{category}</span>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1F1A17]">
              <MapPin className="h-3.5 w-3.5 text-[#D94524]" /> {location}
            </span>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-[#D94524] shadow-[4px_4px_10px_rgba(176,120,90,0.18)]">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
