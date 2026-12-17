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
