import { cache } from 'react';
import { isSupabaseConfigured } from '@promo/supabase';
import { getAuthenticatedPortalContext } from '@promo/supabase/admin';
import {
  mapDbApplicationToModel,
  mapDbCampaignToModel,
  mapDbCategoryToModel,
  mapDbNotificationToModel,
  type BusinessOwner,
  type Campaign,
  type CampaignCategory,
  type InfluencerApplication,
  type PortalNotification,
} from '@promo/shared-types';
import {
  PREVIEW_APPLICATIONS,
  PREVIEW_CAMPAIGNS,
  PREVIEW_CATEGORIES,
  PREVIEW_OWNERS,
} from '@promo/shared-types/preview-data';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export interface OwnerWorkspaceData {
  connected: boolean;
  authenticated: boolean;
  owner: BusinessOwner | null;
  campaigns: Campaign[];
  applications: InfluencerApplication[];
  categories: CampaignCategory[];
  notifications: PortalNotification[];
  defaultStartDate: string;
  defaultDeadline: string;
}

export interface OwnerShellSummary {
  connected: boolean;
  authenticated: boolean;
  ownerId: string;
  userId: string;
  businessName: string;
  fullName: string;
  city: string;
  unreadNotifications: number;
}

export const fetchOwnerShellSummary = cache(async (): Promise<OwnerShellSummary | null> => {
  if (!isSupabaseConfigured()) {
    const owner = PREVIEW_OWNERS[0];
    return {
      connected: false,
      authenticated: false,
      ownerId: owner.id,
      userId: owner.userId,
      businessName: owner.businessName,
      fullName: owner.fullName,
      city: owner.city,
      unreadNotifications: 0,
    };
  }

  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return null;
  }

  const { supabase, profile, publisherProfile } = context;
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', profile.id)
    .eq('is_read', false);

  return {
    connected: true,
    authenticated: true,
    ownerId: publisherProfile.id,
    userId: profile.id,
    businessName: publisherProfile.organizationName,
    fullName: profile.fullName,
    city: publisherProfile.city || profile.city,
    unreadNotifications: count ?? 0,
  };
});

export interface OwnerDashboardStats {
  totalCampaigns: number;
  draftCount: number;
  pendingCount: number;
  publishedCount: number;
  completedCount: number;
  totalApplications: number;
  newSubmissionsCount: number;
  selectedCount: number;
  committedBudget: number;
}

export interface OwnerDashboardData {
  connected: boolean;
  authenticated: boolean;
  owner: BusinessOwner | null;
  stats: OwnerDashboardStats;
  recentApplications: InfluencerApplication[];
}

const OWNER_CAMPAIGN_COLUMNS =
  'id, owner_id, publisher_id, title, brand_name, category, description, platform, campaign_type, custom_promotion_type, location, budget, budget_max, budget_mode, required_influencer_count, filled_slots, start_date, application_deadline, required_timings, content_instructions, special_requirements, status, rejection_reason, applications_count, created_at';

const OWNER_APP_SUMMARY_COLUMNS =
  'id, campaign_id, full_name, mobile_number, email, location, instagram_url, instagram_followers, youtube_url, youtube_subscribers, other_social_links, campaign_budget, budget_mode, expected_charges, budget_accepted, availability, preferred_timings, additional_notes, status, applied_at, campaigns(title, brand_name, budget_mode)';

function buildOwnerFromContext(
  context: NonNullable<Awaited<ReturnType<typeof getAuthenticatedPortalContext>>>,
  campaignsCount = 0
): BusinessOwner | null {
  if (!context.publisherProfile) return null;
  const { profile, publisherProfile } = context;
  return {
    id: publisherProfile.id,
    userId: profile.id,
    fullName: profile.fullName,
    email: profile.email,
    businessName: publisherProfile.organizationName,
    businessType: publisherProfile.publisherType,
    phone: publisherProfile.phone || profile.phone,
    city: publisherProfile.city || profile.city,
    websiteUrl: publisherProfile.websiteUrl || undefined,
    description: publisherProfile.description,
    isActive: profile.isActive,
    campaignsCount,
    createdAt: '',
  };
}

export const fetchOwnerDashboardData = cache(async (): Promise<OwnerDashboardData> => {
  const emptyStats: OwnerDashboardStats = {
    totalCampaigns: 0,
    draftCount: 0,
    pendingCount: 0,
    publishedCount: 0,
    completedCount: 0,
    totalApplications: 0,
    newSubmissionsCount: 0,
    selectedCount: 0,
    committedBudget: 0,
  };

  if (!isSupabaseConfigured()) {
    const owner = PREVIEW_OWNERS[0];
    const campaigns = PREVIEW_CAMPAIGNS.filter((c) => c.ownerId === owner.id);
    const applications = PREVIEW_APPLICATIONS.filter((a) =>
      campaigns.some((c) => c.id === a.campaignId)
    );
    const accepted = applications.filter((a) => a.status === 'ACCEPTED');
    return {
      connected: false,
      authenticated: false,
      owner,
      stats: {
        totalCampaigns: campaigns.length,
        draftCount: campaigns.filter((c) => c.status === 'DRAFT').length,
        pendingCount: campaigns.filter((c) => c.status === 'PENDING_APPROVAL').length,
        publishedCount: campaigns.filter((c) => c.status === 'PUBLISHED').length,
        completedCount: campaigns.filter((c) => c.status === 'COMPLETED').length,
        totalApplications: applications.length,
        newSubmissionsCount: applications.filter((a) => a.status === 'SUBMITTED').length,
        selectedCount: accepted.length,
        committedBudget: accepted.reduce((sum, a) => sum + (a.expectedCharges || a.campaignBudget), 0),
      },
      recentApplications: applications.slice(0, 6),
    };
  }

  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return {
      connected: true,
      authenticated: false,
      owner: null,
      stats: emptyStats,
      recentApplications: [],
    };
  }

  const { supabase, admin, publisherProfile } = context;
  const statsDb = admin ?? supabase;

  const [statsResult, appsResult] = await Promise.all([
    statsDb.rpc('get_owner_dashboard_stats', { p_owner_id: publisherProfile.id }),
    supabase
      .from('campaign_applications')
      .select(OWNER_APP_SUMMARY_COLUMNS)
      .eq('owner_id', publisherProfile.id)
      .order('applied_at', { ascending: false })
      .limit(6),
  ]);

  const rawStats = (statsResult.data ?? {}) as Record<string, unknown>;
  const stats: OwnerDashboardStats = {
    totalCampaigns: Number(rawStats.totalCampaigns ?? 0),
    draftCount: Number(rawStats.draftCount ?? 0),
    pendingCount: Number(rawStats.pendingCount ?? 0),
    publishedCount: Number(rawStats.publishedCount ?? 0),
    completedCount: Number(rawStats.completedCount ?? 0),
    totalApplications: Number(rawStats.totalApplications ?? 0),
    newSubmissionsCount: Number(rawStats.newSubmissionsCount ?? 0),
    selectedCount: Number(rawStats.selectedCount ?? 0),
    committedBudget: Number(rawStats.committedBudget ?? 0),
  };

  return {
    connected: true,
    authenticated: true,
    owner: buildOwnerFromContext(context, stats.totalCampaigns),
    stats,
    recentApplications: (appsResult.data ?? []).map((row) => mapDbApplicationToModel(row)),
  };
});

export const fetchOwnerCreateCampaignData = cache(async (): Promise<{
  businessName: string;
  categories: CampaignCategory[];
  defaultStartDate: string;
  defaultDeadline: string;
}> => {
  const defaultStartDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const defaultDeadline = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

  if (!isSupabaseConfigured()) {
    return {
      businessName: PREVIEW_OWNERS[0].businessName,
      categories: PREVIEW_CATEGORIES.filter((c) => c.isActive),
      defaultStartDate,
      defaultDeadline,
    };
  }

  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return { businessName: '', categories: [], defaultStartDate, defaultDeadline };
  }

  const { supabase, publisherProfile } = context;
  const { data: categoryRows } = await supabase
    .from('campaign_categories')
    .select('id, name, slug, description, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  return {
    businessName: publisherProfile.organizationName,
    categories: (categoryRows ?? []).map((row) => mapDbCategoryToModel(row, 0)),
    defaultStartDate,
    defaultDeadline,
  };
});

export const fetchOwnerCampaignsList = cache(
  async (statusFilter?: 'COMPLETED'): Promise<Campaign[]> => {
    if (!isSupabaseConfigured()) {
      const owner = PREVIEW_OWNERS[0];
      const campaigns = PREVIEW_CAMPAIGNS.filter((c) => c.ownerId === owner.id);
      return statusFilter ? campaigns.filter((c) => c.status === statusFilter) : campaigns;
    }

    const context = await getAuthenticatedPortalContext('OWNER');
    if (!context || !context.publisherProfile) {
      return [];
    }

    const { supabase, publisherProfile } = context;
    let query = supabase
      .from('campaigns')
      .select(OWNER_CAMPAIGN_COLUMNS)
      .or(`owner_id.eq.${publisherProfile.id},publisher_id.eq.${publisherProfile.id}`)
      .order('created_at', { ascending: false })
      .limit(100);

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data } = await query;
    return (data ?? []).map((row) => mapDbCampaignToModel(row));
  }
);

export const fetchOwnerApplicationsList = cache(
  async (statusFilter?: 'ACCEPTED'): Promise<InfluencerApplication[]> => {
    if (!isSupabaseConfigured()) {
      const owner = PREVIEW_OWNERS[0];
      const campIds = new Set(
        PREVIEW_CAMPAIGNS.filter((c) => c.ownerId === owner.id).map((c) => c.id)
      );
      const apps = PREVIEW_APPLICATIONS.filter((a) => campIds.has(a.campaignId));
      return statusFilter ? apps.filter((a) => a.status === statusFilter) : apps;
    }

    const context = await getAuthenticatedPortalContext('OWNER');
    if (!context || !context.publisherProfile) {
      return [];
    }

    const { supabase, publisherProfile } = context;
    const selectClause =
      statusFilter === 'ACCEPTED'
        ? OWNER_APP_SUMMARY_COLUMNS
        : '*, campaigns(title, brand_name, budget_mode)';

    let query = supabase
      .from('campaign_applications')
      .select(selectClause)
      .eq('owner_id', publisherProfile.id)
      .order('applied_at', { ascending: false })
      .limit(100);

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data } = await query;
    return (data ?? []).map((row) => mapDbApplicationToModel(row));
  }
);

export const fetchOwnerSettingsData = cache(async (): Promise<{ owner: BusinessOwner | null }> => {
  if (!isSupabaseConfigured()) {
    return { owner: PREVIEW_OWNERS[0] };
  }
  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return { owner: null };
  }
  return { owner: buildOwnerFromContext(context) };
});

export const fetchOwnerWorkspaceData = cache(async (): Promise<OwnerWorkspaceData> => {
  const defaultStartDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const defaultDeadline = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

  if (!isSupabaseConfigured()) {
    const owner = PREVIEW_OWNERS[0];
    const campaigns = PREVIEW_CAMPAIGNS.filter((c) => c.ownerId === owner.id);
    const applications = PREVIEW_APPLICATIONS.filter((a) =>
      campaigns.some((c) => c.id === a.campaignId)
    );
    return {
      connected: false,
      authenticated: false,
      owner,
      campaigns,
      applications,
      categories: PREVIEW_CATEGORIES.filter((c) => c.isActive),
      notifications: [],
      defaultStartDate,
      defaultDeadline,
    };
  }

  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return {
      connected: true,
      authenticated: false,
      owner: null,
      campaigns: [],
      applications: [],
      categories: [],
      notifications: [],
      defaultStartDate,
      defaultDeadline,
    };
  }

  const { supabase, profile, publisherProfile } = context;

  const [
    { data: campaignRows },
    { data: applicationRows },
    { data: categoryRows },
    { data: notificationRows },
  ] = await Promise.all([
    supabase
      .from('campaigns')
      .select('*')
      .or(`owner_id.eq.${publisherProfile.id},publisher_id.eq.${publisherProfile.id}`)
      .order('created_at', { ascending: false }),
    supabase
      .from('campaign_applications')
      .select('*, campaigns(title, brand_name, budget_mode)')
      .eq('owner_id', publisherProfile.id)
      .order('applied_at', { ascending: false }),
    supabase
      .from('campaign_categories')
      .select('id, name, slug, description, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const campaigns = (campaignRows ?? []).map((row) => mapDbCampaignToModel(row));
  const campaignById = new Map(campaigns.map((c) => [c.id, c]));

  const applications = (applicationRows ?? []).map((row) => {
    const parent = campaignById.get(String(row.campaign_id));
    return mapDbApplicationToModel(row, {
      title: parent?.title,
      businessName: parent?.businessName,
      budgetMode: parent?.budgetMode,
    });
  });

  const categories = (categoryRows ?? []).map((row) =>
    mapDbCategoryToModel(
      row,
      campaigns.filter((c) => c.category === row.name).length
    )
  );

  const notifications = (notificationRows ?? []).map((row) => mapDbNotificationToModel(row));

  const owner: BusinessOwner = {
    id: publisherProfile.id,
    userId: profile.id,
    fullName: profile.fullName,
    email: profile.email,
    businessName: publisherProfile.organizationName,
    businessType: publisherProfile.publisherType,
    phone: publisherProfile.phone || profile.phone,
    city: publisherProfile.city || profile.city,
    websiteUrl: publisherProfile.websiteUrl || undefined,
    description: publisherProfile.description,
    isActive: profile.isActive,
    campaignsCount: campaigns.length,
    createdAt: '',
  };

  return {
    connected: true,
    authenticated: true,
    owner,
    campaigns,
    applications,
    categories,
    notifications,
    defaultStartDate,
    defaultDeadline,
  };
});

export const fetchOwnerCampaignDetail = cache(async (campaignId: string): Promise<{
  connected: boolean;
  campaign: Campaign | null;
  applications: InfluencerApplication[];
}> => {
  if (!isSupabaseConfigured()) {
    const camp = PREVIEW_CAMPAIGNS.find((c) => c.id === campaignId) ?? null;
    const apps = camp ? PREVIEW_APPLICATIONS.filter((a) => a.campaignId === camp.id) : [];
    return { connected: false, campaign: camp, applications: apps };
  }

  if (!isValidUuid(campaignId)) {
    return { connected: true, campaign: null, applications: [] };
  }

  const context = await getAuthenticatedPortalContext('OWNER');
  if (!context || !context.publisherProfile) {
    return { connected: true, campaign: null, applications: [] };
  }

  const { supabase, publisherProfile } = context;

  const { data: campRow } = await supabase
    .from('campaigns')
    .select('*, campaign_requirements(*)')
    .eq('id', campaignId)
    .or(`owner_id.eq.${publisherProfile.id},publisher_id.eq.${publisherProfile.id}`)
    .maybeSingle();

  if (!campRow) {
    return { connected: true, campaign: null, applications: [] };
  }

  const campaign = mapDbCampaignToModel(campRow);
  const { data: appRows } = await supabase
    .from('campaign_applications')
    .select('*')
    .eq('campaign_id', campaign.id)
    .eq('owner_id', publisherProfile.id)
    .order('applied_at', { ascending: false });

  const applications = (appRows ?? []).map((row) =>
    mapDbApplicationToModel(row, {
      title: campaign.title,
      businessName: campaign.businessName,
      budgetMode: campaign.budgetMode,
    })
  );

  return { connected: true, campaign, applications };
});
