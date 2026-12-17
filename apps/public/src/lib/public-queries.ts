import { unstable_cache } from 'next/cache';
import { isSupabaseConfigured } from '@promo/supabase';
import { createStatelessPublicSupabaseClient } from '@promo/supabase/server';
import {
  mapDbCampaignToModel,
  mapDbCategoryToModel,
  mapDbRequirementToModel,
  type Campaign,
  type CampaignCategory,
} from '@promo/shared-types';
import { PREVIEW_CAMPAIGNS, PREVIEW_CATEGORIES } from '@promo/shared-types/preview-data';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

const PUBLIC_CAMPAIGN_SELECT =
  'id, title, brand_name, category, description, platform, campaign_type, custom_promotion_type, location, budget, budget_max, budget_mode, required_influencer_count, filled_slots, start_date, application_deadline, required_timings, content_instructions, special_requirements, status, applications_count, created_at';

const fetchCachedMarketplaceData = unstable_cache(
  async (): Promise<{
    connected: boolean;
    campaigns: Campaign[];
    categories: CampaignCategory[];
  }> => {
    const supabase = createStatelessPublicSupabaseClient();
    if (!supabase) {
      return { connected: false, campaigns: [], categories: [] };
    }

    const [{ data: campaignRows }, { data: categoryRows }] = await Promise.all([
      supabase
        .from('public_campaigns')
        .select(PUBLIC_CAMPAIGN_SELECT)
        .order('created_at', { ascending: false }),
      supabase
        .from('campaign_categories')
        .select('id, name, slug, description, is_active')
        .eq('is_active', true)
        .order('name', { ascending: true }),
    ]);

    const campaigns = (campaignRows ?? []).map((row: Record<string, unknown>) =>
      mapDbCampaignToModel(row, { stripOwnership: true })
    );

    const countByCategory = new Map<string, number>();
    for (const camp of campaigns) {
      countByCategory.set(camp.category, (countByCategory.get(camp.category) ?? 0) + 1);
    }

    const categories = (categoryRows ?? []).map((row: Record<string, unknown>) =>
      mapDbCategoryToModel(row, countByCategory.get(String(row.name)) ?? 0)
    );

    return { connected: true, campaigns, categories };
  },
  ['public-marketplace-data'],
  { revalidate: 15, tags: ['public-marketplace'] }
);

const fetchCachedCampaignById = unstable_cache(
  async (id: string): Promise<{
    connected: boolean;
    campaign: Campaign | null;
  }> => {
    const supabase = createStatelessPublicSupabaseClient();
    if (!supabase) {
      return { connected: false, campaign: null };
    }

    const [{ data: row }, { data: reqRows }] = await Promise.all([
      supabase
        .from('public_campaigns')
        .select(PUBLIC_CAMPAIGN_SELECT)
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('campaign_requirements')
        .select('id, campaign_id, title, description, input_type, options, is_required, display_order')
        .eq('campaign_id', id)
        .order('display_order', { ascending: true }),
    ]);

    if (!row) {
      return { connected: true, campaign: null };
    }

    const requirements = (reqRows ?? []).map((r: Record<string, unknown>) =>
      mapDbRequirementToModel(r)
    );

    return {
      connected: true,
      campaign: mapDbCampaignToModel(row, { stripOwnership: true, requirements }),
    };
  },
  ['public-campaign-by-id'],
  { revalidate: 15, tags: ['public-campaigns'] }
);

export async function fetchPublicMarketplaceData(): Promise<{
  connected: boolean;
  campaigns: Campaign[];
  categories: CampaignCategory[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      campaigns: PREVIEW_CAMPAIGNS.filter((c) => c.status === 'PUBLISHED'),
      categories: PREVIEW_CATEGORIES.filter((cat) => cat.isActive),
    };
  }

  return fetchCachedMarketplaceData();
}

export async function fetchPublicCampaignById(id: string): Promise<{
  connected: boolean;
  campaign: Campaign | null;
}> {
  if (!isSupabaseConfigured()) {
    const fallback = PREVIEW_CAMPAIGNS.find((c) => c.id === id && c.status === 'PUBLISHED') ?? null;
    return { connected: false, campaign: fallback };
  }

  if (!isValidUuid(id)) {
    return { connected: true, campaign: null };
  }

  return fetchCachedCampaignById(id);
}
