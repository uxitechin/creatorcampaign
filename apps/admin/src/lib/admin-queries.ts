import { cache } from 'react';
import { isSupabaseConfigured } from '@promo/supabase';
import { getAuthenticatedPortalContext } from '@promo/supabase/admin';
import {
  mapDbApplicationToModel,
  mapDbAuditLogToModel,
  mapDbCampaignToModel,
  mapDbCategoryToModel,
  mapDbOwnerToModel,
  mapDbSettingsToModel,
  type AuditLogEntry,
  type BusinessOwner,
  type Campaign,
  type CampaignCategory,
  type InfluencerApplication,
  type PlatformSettings,
} from '@promo/shared-types';
import {
  PREVIEW_APPLICATIONS,
  PREVIEW_CAMPAIGNS,
  PREVIEW_CATEGORIES,
  PREVIEW_OWNERS,
  PREVIEW_PLATFORM_SETTINGS,
} from '@promo/shared-types/preview-data';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export interface AdminShellSummary {
  connected: boolean;
  authenticated: boolean;
  adminEmail: string | null;
  adminName: string | null;
  pendingApprovalsCount: number;
}

export interface AdminDashboardData {
  connected: boolean;
  authenticated: boolean;
  totalOwners: number;
  activeOwners: number;
  totalCampaigns: number;
  publishedCampaigns: number;
  pendingApprovalsCount: number;
  totalApplications: number;
  acceptedApplications: number;
  pendingCampaigns: Campaign[];
  recentApplications: InfluencerApplication[];
}

export interface AdminWorkspaceData {
  connected: boolean;
  authenticated: boolean;
  adminEmail: string | null;
  adminName: string | null;
  owners: BusinessOwner[];
  campaigns: Campaign[];
  applications: InfluencerApplication[];
  categories: CampaignCategory[];
  settings: PlatformSettings;
  auditLogs: AuditLogEntry[];
}

export const fetchAdminShellSummary = cache(async (): Promise<AdminShellSummary> => {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      authenticated: false,
      adminEmail: null,
      adminName: 'Admin Preview',
      pendingApprovalsCount: PREVIEW_CAMPAIGNS.filter((c) => c.status === 'PENDING_APPROVAL').length,
    };
  }

  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) {
    return {
      connected: true,
      authenticated: false,
      adminEmail: null,
      adminName: null,
      pendingApprovalsCount: 0,
    };
  }

  const db = context.admin ?? context.supabase;
  const { count } = await db
    .from('campaigns')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'PENDING_APPROVAL');

  return {
    connected: true,
    authenticated: true,
    adminEmail: context.profile.email,
    adminName: context.profile.fullName || 'Platform Admin',
    pendingApprovalsCount: count ?? 0,
  };
});

const ADMIN_CAMPAIGN_COLUMNS =
  'id, owner_id, publisher_id, title, brand_name, category, description, platform, campaign_type, custom_promotion_type, location, budget, budget_max, budget_mode, required_influencer_count, filled_slots, start_date, application_deadline, required_timings, content_instructions, special_requirements, status, rejection_reason, applications_count, created_at';

const ADMIN_APP_SUMMARY_COLUMNS =
  'id, campaign_id, full_name, mobile_number, email, location, instagram_url, instagram_followers, youtube_url, youtube_subscribers, other_social_links, campaign_budget, budget_mode, expected_charges, budget_accepted, availability, preferred_timings, additional_notes, status, applied_at, campaigns(title, brand_name, budget_mode)';

export const fetchAdminDashboardData = cache(async (): Promise<AdminDashboardData> => {
  if (!isSupabaseConfigured()) {
    const pendingCampaigns = PREVIEW_CAMPAIGNS.filter((c) => c.status === 'PENDING_APPROVAL');
    return {
      connected: false,
      authenticated: false,
      totalOwners: PREVIEW_OWNERS.length,
      activeOwners: PREVIEW_OWNERS.filter((o) => o.isActive).length,
      totalCampaigns: PREVIEW_CAMPAIGNS.length,
      publishedCampaigns: PREVIEW_CAMPAIGNS.filter((c) => c.status === 'PUBLISHED').length,
      pendingApprovalsCount: pendingCampaigns.length,
      totalApplications: PREVIEW_APPLICATIONS.length,
      acceptedApplications: PREVIEW_APPLICATIONS.filter((a) => a.status === 'ACCEPTED').length,
      pendingCampaigns: pendingCampaigns.slice(0, 5),
      recentApplications: PREVIEW_APPLICATIONS.slice(0, 5),
    };
  }

  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) {
    return {
      connected: true,
      authenticated: false,
      totalOwners: 0,
      activeOwners: 0,
      totalCampaigns: 0,
      publishedCampaigns: 0,
      pendingApprovalsCount: 0,
      totalApplications: 0,
      acceptedApplications: 0,
      pendingCampaigns: [],
      recentApplications: [],
    };
  }

  const db = context.admin ?? context.supabase;

  const [statsRes, pendingRowsRes, recentAppRowsRes] = await Promise.all([
    db.rpc('get_admin_dashboard_stats'),
    db
      .from('campaigns')
      .select(ADMIN_CAMPAIGN_COLUMNS)
      .eq('status', 'PENDING_APPROVAL')
      .order('created_at', { ascending: false })
      .limit(5),
    db
      .from('campaign_applications')
      .select(ADMIN_APP_SUMMARY_COLUMNS)
      .order('applied_at', { ascending: false })
      .limit(5),
  ]);

  const rawStats = (statsRes.data ?? {}) as Record<string, unknown>;

  return {
    connected: true,
    authenticated: true,
    totalOwners: Number(rawStats.totalOwners ?? 0),
    activeOwners: Number(rawStats.activeOwners ?? 0),
    totalCampaigns: Number(rawStats.totalCampaigns ?? 0),
    publishedCampaigns: Number(rawStats.publishedCampaigns ?? 0),
    pendingApprovalsCount: Number(rawStats.pendingApprovalsCount ?? 0),
    totalApplications: Number(rawStats.totalApplications ?? 0),
    acceptedApplications: Number(rawStats.acceptedApplications ?? 0),
    pendingCampaigns: (pendingRowsRes.data ?? []).map((row) => mapDbCampaignToModel(row)),
    recentApplications: (recentAppRowsRes.data ?? []).map((row) => mapDbApplicationToModel(row)),
  };
});

export const fetchAdminOwnersPageData = cache(async (): Promise<BusinessOwner[]> => {
  if (!isSupabaseConfigured()) return PREVIEW_OWNERS;
  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) return [];

  const db = context.admin ?? context.supabase;
  const [{ data: ownerRows }, { data: campOwners }] = await Promise.all([
    db
      .from('publisher_profiles')
      .select('*, profiles(id, email, full_name, phone, city, is_active, is_suspended)')
      .order('created_at', { ascending: false }),
    db.from('campaigns').select('owner_id, publisher_id'),
  ]);

  const ownerCampaignCount = new Map<string, number>();
  for (const row of campOwners ?? []) {
    const oid = String(row.owner_id ?? row.publisher_id ?? '');
    if (oid) ownerCampaignCount.set(oid, (ownerCampaignCount.get(oid) ?? 0) + 1);
  }

  return (ownerRows ?? []).map((row) =>
    mapDbOwnerToModel(row, ownerCampaignCount.get(String(row.id)) ?? 0)
  );
});

export const fetchAdminCampaignsPageData = cache(async (): Promise<Campaign[]> => {
  if (!isSupabaseConfigured()) return PREVIEW_CAMPAIGNS;
  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) return [];

  const db = context.admin ?? context.supabase;
  const { data: campaignRows } = await db
    .from('campaigns')
    .select(ADMIN_CAMPAIGN_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(150);

  return (campaignRows ?? []).map((row) => mapDbCampaignToModel(row));
});

export const fetchAdminApplicationsPageData = cache(async (): Promise<InfluencerApplication[]> => {
  if (!isSupabaseConfigured()) return PREVIEW_APPLICATIONS;
  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) return [];

  const db = context.admin ?? context.supabase;
  const { data: appRows } = await db
    .from('campaign_applications')
    .select('*, campaigns(title, brand_name, budget_mode)')
    .order('applied_at', { ascending: false })
    .limit(120);

  return (appRows ?? []).map((row) => mapDbApplicationToModel(row));
});

export const fetchAdminReportsPageData = cache(async () => {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      campaigns: PREVIEW_CAMPAIGNS,
      applications: PREVIEW_APPLICATIONS,
      categories: PREVIEW_CATEGORIES,
    };
  }
  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) {
    return {
      connected: true,
      campaigns: [] as Campaign[],
      applications: [] as InfluencerApplication[],
      categories: [] as CampaignCategory[],
    };
  }

  const db = context.admin ?? context.supabase;
  const [{ data: campaignRows }, { data: appRows }, { data: categoryRows }] = await Promise.all([
    db.from('campaigns').select(ADMIN_CAMPAIGN_COLUMNS).order('created_at', { ascending: false }).limit(300),
    db
      .from('campaign_applications')
      .select(ADMIN_APP_SUMMARY_COLUMNS)
      .order('applied_at', { ascending: false })
      .limit(300),
    db.from('campaign_categories').select('id, name, slug, description, is_active').order('name', { ascending: true }),
  ]);

  const campaigns = (campaignRows ?? []).map((row) => mapDbCampaignToModel(row));
  const applications = (appRows ?? []).map((row) => mapDbApplicationToModel(row));
  const categories = (categoryRows ?? []).map((row) =>
    mapDbCategoryToModel(row, campaigns.filter((c) => c.category === row.name).length)
  );

  return { connected: true, campaigns, applications, categories };
});

export const fetchAdminSettingsPageData = cache(async () => {
  if (!isSupabaseConfigured()) {
    return {
      settings: PREVIEW_PLATFORM_SETTINGS,
      categories: PREVIEW_CATEGORIES,
    };
  }
  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) {
    return {
      settings: mapDbSettingsToModel(null),
      categories: [] as CampaignCategory[],
    };
  }

  const db = context.admin ?? context.supabase;
  const [{ data: settingsRow }, { data: categoryRows }, { data: campCats }] = await Promise.all([
    db.from('platform_settings').select('*').eq('id', 'global_settings').maybeSingle(),
    db.from('campaign_categories').select('*').order('name', { ascending: true }),
    db.from('campaigns').select('category'),
  ]);

  const countByCat = new Map<string, number>();
  for (const c of campCats ?? []) {
    const key = String(c.category ?? '');
    if (key) countByCat.set(key, (countByCat.get(key) ?? 0) + 1);
  }

  return {
    settings: mapDbSettingsToModel(settingsRow),
    categories: (categoryRows ?? []).map((row) =>
      mapDbCategoryToModel(row, countByCat.get(String(row.name)) ?? 0)
    ),
  };
});

export const fetchAdminWorkspaceData = cache(async (): Promise<AdminWorkspaceData> => {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      authenticated: false,
      adminEmail: null,
      adminName: 'Admin Preview',
      owners: PREVIEW_OWNERS,
      campaigns: PREVIEW_CAMPAIGNS,
      applications: PREVIEW_APPLICATIONS,
      categories: PREVIEW_CATEGORIES,
      settings: PREVIEW_PLATFORM_SETTINGS,
      auditLogs: [],
    };
  }

  const context = await getAuthenticatedPortalContext('ADMIN');
  if (!context) {
    return {
      connected: true,
      authenticated: false,
      adminEmail: null,
      adminName: null,
      owners: [],
      campaigns: [],
      applications: [],
      categories: [],
      settings: mapDbSettingsToModel(null),
      auditLogs: [],
    };
  }

  const db = context.admin ?? context.supabase;

  const [
    { data: ownerRows },
    { data: campaignRows },
    { data: appRows },
    { data: categoryRows },
    { data: settingsRow },
    { data: auditRows },
  ] = await Promise.all([
    db
      .from('publisher_profiles')
      .select('*, profiles(id, email, full_name, phone, city, is_active, is_suspended)')
      .order('created_at', { ascending: false }),
    db.from('campaigns').select('*').order('created_at', { ascending: false }),
    db
      .from('campaign_applications')
      .select('*, campaigns(title, brand_name, budget_mode)')
      .order('applied_at', { ascending: false }),
    db.from('campaign_categories').select('*').order('name', { ascending: true }),
    db.from('platform_settings').select('*').eq('id', 'global_settings').maybeSingle(),
    db.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(25),
  ]);

  const campaigns = (campaignRows ?? []).map((row) => mapDbCampaignToModel(row));
  const campaignById = new Map(campaigns.map((c) => [c.id, c]));

  const ownerCampaignCount = new Map<string, number>();
  for (const camp of campaigns) {
    ownerCampaignCount.set(camp.ownerId, (ownerCampaignCount.get(camp.ownerId) ?? 0) + 1);
  }

  const owners = (ownerRows ?? []).map((row) =>
    mapDbOwnerToModel(row, ownerCampaignCount.get(String(row.id)) ?? 0)
  );

  const applications = (appRows ?? []).map((row) => {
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

  return {
    connected: true,
    authenticated: true,
    adminEmail: context.profile.email,
    adminName: context.profile.fullName || 'Platform Admin',
    owners,
    campaigns,
    applications,
    categories,
    settings: mapDbSettingsToModel(settingsRow),
    auditLogs: (auditRows ?? []).map((row) => mapDbAuditLogToModel(row)),
  };
});
