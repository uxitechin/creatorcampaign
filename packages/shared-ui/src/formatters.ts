import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(num);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatShortDate(dateInput: string): string {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return dateInput;
  return `${MONTHS[parsed.getUTCMonth()]} ${String(parsed.getUTCDate()).padStart(2, '0')}, ${parsed.getUTCFullYear()}`;
}

export function formatPromotionLabel(
  promotionType: string,
  customPromotionType?: string | null
): string {
  const upper = String(promotionType ?? '').toUpperCase();
  if (upper === 'CUSTOM' && customPromotionType?.trim()) {
    return customPromotionType.trim();
  }
  if (upper === 'PRODUCT') return 'Product';
  if (upper === 'BARTER') return 'Barter';
  if (upper === 'HYBRID') return 'Hybrid';
  if (upper === 'CUSTOM') return 'Custom';
  return 'Paid';
}

export function formatBudgetModeLabel(budgetMode: string): string {
  const upper = String(budgetMode ?? '').toUpperCase();
  if (upper === 'NEGOTIABLE') return 'Negotiable Budget';
  if (upper === 'PROFILE_BASED') return 'Budget Based on Profile';
  return 'Fixed Budget';
}

export function formatBudgetSummary(campaign: {
  budget: number;
  budgetMax?: number | null;
  budgetMode: string;
}): string {
  const upper = String(campaign.budgetMode ?? '').toUpperCase();
  if (upper === 'PROFILE_BASED') {
    return 'Based on Profile';
  }
  if (upper === 'NEGOTIABLE') {
    if (campaign.budgetMax && campaign.budgetMax > campaign.budget && campaign.budget > 0) {
      return `${formatCurrency(campaign.budget)} – ${formatCurrency(campaign.budgetMax)}`;
    }
    return campaign.budget > 0 ? `${formatCurrency(campaign.budget)}+` : 'Negotiable';
  }
  return formatCurrency(campaign.budget);
}
