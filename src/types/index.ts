export type UserRole = 'CREATOR' | 'PUBLISHER' | 'SUPER_ADMIN';
export type PublisherType = 'BRAND' | 'AGENCY' | 'COORDINATOR';
export type PlatformType = 'INSTAGRAM' | 'YOUTUBE' | 'OTHER';
export type CampaignType = 'PAID' | 'BARTER' | 'HYBRID';
export type ShootType =
  | 'HOME_SHOOT'
  | 'STUDIO_SHOOT'
  | 'OUTDOOR_SHOOT'
  | 'FACE_TO_CAMERA'
  | 'VOICEOVER'
  | 'PRODUCT_REVIEW'
  | 'UNBOXING'
  | 'EVENT_COVERAGE'
  | 'CUSTOM';

export type VisibilityType = 'PUBLIC' | 'SELECTED_CATEGORIES' | 'INVITE_ONLY';
export type CampaignStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'ACTIVE' | 'PAUSED' | 'CLOSED';
export type ApplicationStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'CAMPAIGN_CLOSED';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  display_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  city?: string | null;
  bio?: string | null;
  role: UserRole;
  is_active: boolean;
  is_suspended?: boolean;
  suspension_reason?: string | null;
  flagged_for_review?: boolean;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatorSocialAccount {
  id: string;
  creator_id: string;
  platform: PlatformType;
  handle: string;
  profile_url: string;
  current_followers: number;
  current_subscribers: number;
  avg_reach: number;
  last_updated_at: string;
  verification_screenshot_url?: string | null;
}

export interface FollowerHistory {
  id: string;
  social_account_id: string;
  follower_count: number;
  subscriber_count: number;
  reach_count: number;
  screenshot_url?: string | null;
  recorded_at: string;
}

export interface CreatorProfile {
  id: string;
  user_id: string;
  categories: string[];
  languages: string[];
  expected_price_min: number;
  expected_price_max: number;
  contact_preferences: string;
  profile_completion_percentage: number;
  user?: Profile;
  social_accounts?: CreatorSocialAccount[];
}

export interface PublisherProfile {
  id: string;
  user_id: string;
  organization_name: string;
  publisher_type: PublisherType;
  website_url?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  phone?: string | null;
  industry?: string | null; // for Brands
  services?: string | null; // for Agencies
  represented_brands?: string | null; // for Agencies & Middlemen
  description?: string | null;
  verified: boolean;
  user?: Profile;
}

export interface CampaignInvitation {
  id: string;
  campaign_id: string;
  creator_id: string;
  invited_by: string;
  status: 'INVITED' | 'VIEWED' | 'APPLIED' | 'DECLINED' | 'EXPIRED';
  created_at: string;
  campaign?: Campaign;
  creator?: CreatorProfile;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  previous_status: ApplicationStatus;
  new_status: ApplicationStatus;
  changed_by: string;
  timestamp: string;
  notes?: string;
}

export interface Campaign {
  id: string;
  publisher_id: string;
  title: string;
  brand_name: string;
  description: string;
  category: string;
  campaign_type: CampaignType;
  banner_url?: string | null;
  platform: PlatformType;
  languages: string[];
  location: string;
  is_remote: boolean;
  min_followers: number;
  max_followers?: number | null;
  required_creator_categories: string[];
  required_gender?: string | null;
  required_city?: string | null;
  min_engagement_rate?: number | null;
  preferred_experience?: string | null;
  shoot_types: ShootType[];
  custom_shoot_requirements?: string | null;
  reels_count: number;
  stories_count: number;
  posts_count: number;
  video_duration_seconds?: number | null;
  other_deliverables?: string | null;
  budget_min: number;
  budget_max: number;
  product_details?: string | null;
  start_date?: string | null;
  application_deadline: string;
  shoot_date?: string | null;
  submission_deadline?: string | null;
  content_instructions?: string | null;
  special_requirements?: string | null;
  contact_instructions?: string | null;
  visibility: VisibilityType;
  status: CampaignStatus;
  moderation_status?: 'APPROVED' | 'PENDING_REVIEW' | 'REJECTED';
  rejection_reason?: string | null;
  moderated_by?: string | null;
  moderated_at?: string | null;
  created_at: string;
  updated_at: string;
  publisher?: PublisherProfile;
  _count?: {
    applications: number;
  };
}

export interface ApplicationSnapshot {
  full_name: string;
  display_name?: string | null;
  avatar_url?: string | null;
  city?: string | null;
  bio?: string | null;
  platform: PlatformType;
  handle: string;
  profile_url: string;
  followers: number;
  subscribers: number;
  avg_reach: number;
  categories: string[];
  languages: string[];
  expected_price_min: number;
  expected_price_max: number;
}

export interface CampaignApplication {
  id: string;
  campaign_id: string;
  creator_id: string;
  status: ApplicationStatus;
  snapshot_followers: number;
  snapshot_subscribers: number;
  snapshot_reach: number;
  snapshot_expected_price?: number | null;
  snapshot_profile: ApplicationSnapshot;
  creator_pitch?: string | null;
  creator_quote_price?: number | null;
  publisher_notes?: string | null;
  applied_at: string;
  updated_at: string;
  campaign?: Campaign;
  creator?: CreatorProfile;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface SavedCampaign {
  id: string;
  creator_id: string;
  campaign_id: string;
  saved_at: string;
}

export interface ActivityItem {
  id: string;
  creator_id: string;
  type: 'APPLICATION_SUBMITTED' | 'APPLICATION_SHORTLISTED' | 'APPLICATION_ACCEPTED' | 'APPLICATION_REJECTED' | 'STATS_UPDATED' | 'PROFILE_UPDATED' | 'CAMPAIGN_SAVED';
  title: string;
  description: string;
  timestamp: string;
  link_url?: string;
}

export interface CreatorSettings {
  profile_visibility: 'PUBLIC' | 'BRAND_ONLY' | 'PRIVATE';
  show_phone_to_accepted: boolean;
  email_notifications_applications: boolean;
  email_notifications_campaigns: boolean;
  email_digest: 'DAILY' | 'WEEKLY' | 'NEVER';
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  entity_type: 'CAMPAIGN' | 'USER' | 'APPLICATION' | 'SETTINGS' | 'MODERATION';
  entity_id: string;
  previous_value?: string | null;
  new_value?: string | null;
  reason?: string | null;
  timestamp: string;
}

export interface ModerationReport {
  id: string;
  reporter_id: string;
  reporter_name: string;
  entity_type: 'CREATOR' | 'PUBLISHER' | 'CAMPAIGN';
  entity_id: string;
  entity_title: string;
  reason: string;
  details: string;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  admin_notes?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export interface PlatformSettings {
  platform_name: string;
  campaign_moderation_enabled: boolean;
  allow_creator_registration: boolean;
  allow_publisher_registration: boolean;
  default_campaign_visibility: VisibilityType;
  allowed_platforms: PlatformType[];
  min_payout_amount: number;
  maintenance_mode: boolean;
}

