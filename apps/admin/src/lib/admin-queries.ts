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

export async function fetchAdminWorkspaceData(): Promise<AdminWorkspaceData> {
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
}
