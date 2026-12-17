import type {
  ApplicationCustomAnswer,
  ApplicationStatus,
  AuditLogEntry,
  BudgetMode,
  BusinessOwner,
  Campaign,
  CampaignCategory,
  CampaignRequirement,
  CampaignStatus,
  InfluencerApplication,
  PlatformSettings,
  PortalNotification,
  PromotionType,
  RequirementInputType,
  SocialPlatform,
} from './index';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DbRow = Record<string, any>;

export function normalizeCampaignStatus(value: unknown): CampaignStatus {
  const s = String(value ?? '').toUpperCase();
  if (s === 'ACTIVE' || s === 'PUBLISHED') return 'PUBLISHED';
  if (s === 'DRAFT') return 'DRAFT';
  if (s === 'PENDING_APPROVAL') return 'PENDING_APPROVAL';
  if (s === 'REJECTED') return 'REJECTED';
  if (s === 'CLOSED' || s === 'PAUSED') return 'CLOSED';
  if (s === 'COMPLETED') return 'COMPLETED';
  return 'PENDING_APPROVAL';
}

export function normalizeApplicationStatus(value: unknown): ApplicationStatus {
  const s = String(value ?? '').toUpperCase();
  if (s === 'ACCEPTED') return 'ACCEPTED';
  if (s === 'REJECTED' || s === 'WITHDRAWN' || s === 'CAMPAIGN_CLOSED') return 'REJECTED';
  if (s === 'UNDER_REVIEW' || s === 'SHORTLISTED') return 'UNDER_REVIEW';
  return 'SUBMITTED';
}

export function normalizePlatform(value: unknown): SocialPlatform {
  const s = String(value ?? '').toUpperCase();
  if (s === 'INSTAGRAM' || s === 'YOUTUBE' || s === 'BOTH' || s === 'OTHER') return s;
  return 'INSTAGRAM';
}

export function normalizePromotionType(value: unknown): PromotionType {
  const s = String(value ?? '').toUpperCase();
  if (s === 'PAID' || s === 'BARTER' || s === 'PRODUCT' || s === 'CUSTOM' || s === 'HYBRID') {
    return s;
  }
  return 'PAID';
}

export function normalizeBudgetMode(value: unknown): BudgetMode {
  const s = String(value ?? '').toUpperCase();
  if (s === 'NEGOTIABLE') return 'NEGOTIABLE';
  if (s === 'PROFILE_BASED') return 'PROFILE_BASED';
  return 'FIXED';
}

const VALID_INPUT_TYPES = new Set<RequirementInputType>([
  'SHORT_TEXT',
  'LONG_TEXT',
  'NUMBER',
  'EMAIL',
  'PHONE',
  'URL',
  'YES_NO',
  'SINGLE_SELECT',
  'MULTI_SELECT',
  'DATE',
]);

export function mapDbRequirementToModel(row: DbRow): CampaignRequirement {
  const rawType = String(row.input_type ?? row.inputType ?? 'SHORT_TEXT').toUpperCase() as RequirementInputType;
  const inputType: RequirementInputType = VALID_INPUT_TYPES.has(rawType) ? rawType : 'SHORT_TEXT';
  const rawOpts = Array.isArray(row.options) ? row.options : [];
  return {
    id: String(row.id ?? ''),
    campaignId: row.campaign_id ? String(row.campaign_id) : undefined,
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    inputType,
    options: rawOpts.map((item) => String(item ?? '').trim()).filter(Boolean),
    isRequired: row.is_required !== undefined ? Boolean(row.is_required) : Boolean(row.isRequired ?? true),
    displayOrder: Number(row.display_order ?? row.displayOrder ?? 0),
  };
}

export function mapDbCampaignToModel(
  row: DbRow,
  options?: { stripOwnership?: boolean; requirements?: CampaignRequirement[] }
): Campaign {
  const stripOwnership = Boolean(options?.stripOwnership);
  const embeddedReqs = Array.isArray(row.campaign_requirements)
    ? (row.campaign_requirements as DbRow[])
        .map((req) => mapDbRequirementToModel(req))
        .sort((a, b) => a.displayOrder - b.displayOrder)
    : undefined;
  const requirements = options?.requirements ?? embeddedReqs;

  return {
    id: String(row.id),
    ownerId: stripOwnership ? '' : String(row.owner_id ?? row.publisher_id ?? ''),
    title: String(row.title ?? ''),
    businessName: String(row.brand_name ?? ''),
    category: String(row.category ?? ''),
    description: String(row.description ?? ''),
    platform: normalizePlatform(row.platform),
    promotionType: normalizePromotionType(row.campaign_type),
    customPromotionType: row.custom_promotion_type ? String(row.custom_promotion_type) : null,
    location: String(row.location ?? ''),
    budget: Number(row.budget ?? 0),
    budgetMax:
      row.budget_max !== null && row.budget_max !== undefined ? Number(row.budget_max) : null,
    budgetMode: normalizeBudgetMode(row.budget_mode),
    requiredInfluencerCount: Number(row.required_influencer_count ?? 1),
    filledSlots: Number(row.filled_slots ?? 0),
    startDate: row.start_date ? String(row.start_date).slice(0, 10) : String(row.created_at ?? '').slice(0, 10),
    applicationDeadline: String(row.application_deadline ?? ''),
    requiredTimings: String(row.required_timings ?? ''),
    specialInstructions: String(row.content_instructions ?? ''),
    additionalInformation: String(row.special_requirements ?? ''),
    status: normalizeCampaignStatus(row.status),
    rejectionReason: row.rejection_reason ?? null,
    applicationsCount: Number(row.applications_count ?? 0),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    requirements,
  };
}

export function mapDbApplicationToModel(
  row: DbRow,
  campaignMeta?: { title?: string; businessName?: string; budgetMode?: BudgetMode }
): InfluencerApplication {
  const joinedCampaign = (row.campaigns ?? row.campaign ?? null) as DbRow | null;
  const rawAnswers = Array.isArray(row.custom_answers) ? (row.custom_answers as DbRow[]) : [];
  const customAnswers: ApplicationCustomAnswer[] = rawAnswers.map((ans) => ({
    requirementId: String(ans.requirementId ?? ans.requirement_id ?? ''),
    title: String(ans.title ?? ''),
    description: ans.description ? String(ans.description) : undefined,
    inputType: VALID_INPUT_TYPES.has(String(ans.inputType ?? ans.input_type ?? 'SHORT_TEXT') as RequirementInputType)
      ? (String(ans.inputType ?? ans.input_type ?? 'SHORT_TEXT') as RequirementInputType)
      : 'SHORT_TEXT',
    options: Array.isArray(ans.options) ? ans.options.map((o) => String(o)) : undefined,
    isRequired: Boolean(ans.isRequired ?? ans.is_required ?? false),
    value: (ans.value ?? null) as ApplicationCustomAnswer['value'],
  }));

  const rawSnapshot = Array.isArray(row.requirements_snapshot)
    ? (row.requirements_snapshot as DbRow[]).map((r) => mapDbRequirementToModel(r))
    : [];

  return {
    id: String(row.id),
    campaignId: String(row.campaign_id),
    campaignTitle: String(campaignMeta?.title ?? joinedCampaign?.title ?? 'Campaign'),
    businessName: String(campaignMeta?.businessName ?? joinedCampaign?.brand_name ?? 'Business'),
    fullName: String(row.full_name ?? ''),
    mobileNumber: String(row.mobile_number ?? ''),
    email: String(row.email ?? ''),
    location: String(row.location ?? ''),
    instagramUrl: row.instagram_url ?? undefined,
    instagramFollowers: Number(row.instagram_followers ?? 0),
    youtubeUrl: row.youtube_url ?? undefined,
    youtubeSubscribers: Number(row.youtube_subscribers ?? 0),
    otherSocialLinks: row.other_social_links ?? undefined,
    campaignBudget: Number(row.campaign_budget ?? 0),
    budgetMode: normalizeBudgetMode(row.budget_mode ?? campaignMeta?.budgetMode ?? joinedCampaign?.budget_mode),
    expectedCharges: row.expected_charges !== null && row.expected_charges !== undefined ? Number(row.expected_charges) : null,
    budgetAccepted: Boolean(row.budget_accepted),
    availability: String(row.availability ?? ''),
    preferredTimings: String(row.preferred_timings ?? ''),
    additionalNotes: String(row.additional_notes ?? ''),
    customAnswers,
    requirementsSnapshot: rawSnapshot,
    status: normalizeApplicationStatus(row.status),
    submittedAt: String(row.applied_at ?? row.created_at ?? new Date().toISOString()),
  };
}

export function mapDbOwnerToModel(row: DbRow, campaignsCount = 0): BusinessOwner {
  const profile = (row.profiles ?? row.profile ?? {}) as DbRow;
  const pubType = String(row.publisher_type ?? 'BRAND').toUpperCase();
  const businessType: 'BRAND' | 'AGENCY' | 'COORDINATOR' =
    pubType === 'AGENCY' || pubType === 'COORDINATOR' ? pubType : 'BRAND';

  return {
    id: String(row.id),
    userId: String(row.user_id),
    fullName: String(row.full_name ?? profile.full_name ?? row.organization_name ?? 'Business Owner'),
    email: String(row.work_email ?? profile.email ?? ''),
    businessName: String(row.organization_name ?? 'Brand Partner'),
    businessType,
    phone: String(row.phone ?? profile.phone ?? ''),
    addressLine1: row.address_line_1 ?? undefined,
    addressLine2: row.address_line_2 ?? undefined,
    city: String(row.city ?? profile.city ?? ''),
    state: row.state ?? undefined,
    postalCode: row.postal_code ?? undefined,
    country: row.country ?? undefined,
    websiteUrl: row.website_url ?? undefined,
    description: String(row.description ?? ''),
    isActive: profile.is_active !== false && profile.is_suspended !== true,
    accountStatus: row.account_status ? String(row.account_status) : undefined,
    campaignsCount,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapDbCategoryToModel(row: DbRow, campaignCount = 0): CampaignCategory {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    slug: String(row.slug ?? ''),
    description: String(row.description ?? ''),
    isActive: Boolean(row.is_active ?? true),
    campaignCount,
  };
}

export function mapDbSettingsToModel(row: DbRow | null | undefined): PlatformSettings {
  return {
    platformName: String(row?.platform_name ?? 'CREATORS CAMPAIGN'),
    requireCampaignApproval: row?.require_campaign_approval !== false,
    allowOwnerRegistration: row?.allow_owner_registration !== false,
    maintenanceMode: Boolean(row?.maintenance_mode ?? false),
    minCampaignBudget: Number(row?.min_campaign_budget ?? 500),
    supportEmail: String(row?.support_email ?? 'support@creatorscampaign.com'),
  };
}

export function mapDbNotificationToModel(row: DbRow): PortalNotification {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    linkUrl: row.link_url ?? null,
    isRead: Boolean(row.is_read ?? false),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export function mapDbAuditLogToModel(row: DbRow): AuditLogEntry {
  return {
    id: String(row.id),
    actorName: String(row.actor_name ?? 'System'),
    actorRole: String(row.actor_role ?? 'ADMIN'),
    action: String(row.action ?? ''),
    entityType: String(row.entity_type ?? ''),
    entityId: String(row.entity_id ?? ''),
    previousValue: row.previous_value ?? null,
    newValue: row.new_value ?? null,
    reason: row.reason ?? null,
    timestamp: String(row.timestamp ?? new Date().toISOString()),
  };
}
