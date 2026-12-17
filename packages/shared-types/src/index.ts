export type AuthRole = 'ADMIN' | 'OWNER';

export type SocialPlatform = 'INSTAGRAM' | 'YOUTUBE' | 'BOTH' | 'OTHER';

export type PromotionType = 'PAID' | 'BARTER' | 'PRODUCT' | 'CUSTOM' | 'HYBRID';

export type BudgetMode = 'FIXED' | 'NEGOTIABLE' | 'PROFILE_BASED';

export type RequirementInputType =
  | 'SHORT_TEXT'
  | 'LONG_TEXT'
  | 'NUMBER'
  | 'EMAIL'
  | 'PHONE'
  | 'URL'
  | 'YES_NO'
  | 'SINGLE_SELECT'
  | 'MULTI_SELECT'
  | 'DATE';

export interface CampaignRequirement {
  id: string;
  campaignId?: string;
  title: string;
  description: string;
  inputType: RequirementInputType;
  options: string[];
  isRequired: boolean;
  displayOrder: number;
}

export interface ApplicationCustomAnswer {
  requirementId: string;
  title: string;
  description?: string;
  inputType: RequirementInputType;
  options?: string[];
  isRequired: boolean;
  value: string | string[] | number | boolean | null;
}

export type CampaignStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'CLOSED'
  | 'COMPLETED';

export type ApplicationStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ACCEPTED'
  | 'REJECTED';

export interface CampaignCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  campaignCount: number;
}

export interface BusinessOwner {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  businessName: string;
  businessType: 'BRAND' | 'AGENCY' | 'COORDINATOR';
  phone: string;
  addressLine1?: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country?: string;
  websiteUrl?: string;
  description: string;
  isActive: boolean;
  accountStatus?: string;
  campaignsCount: number;
  createdAt: string;
}

export interface Campaign {
  id: string;
  ownerId: string;
  title: string;
  businessName: string;
  category: string;
  description: string;
  platform: SocialPlatform;
  promotionType: PromotionType;
  customPromotionType?: string | null;
  location: string;
  budget: number;
  budgetMax?: number | null;
  budgetMode: BudgetMode;
  requirements?: CampaignRequirement[];
  requiredInfluencerCount: number;
  filledSlots: number;
  startDate: string;
  applicationDeadline: string;
  requiredTimings: string;
  specialInstructions: string;
  additionalInformation: string;
  status: CampaignStatus;
  rejectionReason?: string | null;
  applicationsCount: number;
  createdAt: string;
}

export interface InfluencerApplication {
  id: string;
  campaignId: string;
  campaignTitle: string;
  businessName: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  location: string;
  instagramUrl?: string;
  instagramFollowers: number;
  youtubeUrl?: string;
  youtubeSubscribers: number;
  otherSocialLinks?: string;
  campaignBudget: number;
  budgetMode: BudgetMode;
  expectedCharges: number | null;
  budgetAccepted: boolean;
  availability: string;
  preferredTimings: string;
  additionalNotes: string;
  customAnswers?: ApplicationCustomAnswer[];
  requirementsSnapshot?: CampaignRequirement[];
  status: ApplicationStatus;
  submittedAt: string;
}

export interface PlatformSettings {
  platformName: string;
  requireCampaignApproval: boolean;
  allowOwnerRegistration: boolean;
  maintenanceMode: boolean;
  minCampaignBudget: number;
  supportEmail: string;
}

export interface PortalNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue: string | null;
  newValue: string | null;
  reason: string | null;
  timestamp: string;
}

export * from './mappers';
