export type AuthRole = 'ADMIN' | 'OWNER';

export type SocialPlatform = 'INSTAGRAM' | 'YOUTUBE' | 'BOTH' | 'OTHER';

export type PromotionType = 'PAID' | 'BARTER' | 'HYBRID';

export type BudgetMode = 'FIXED' | 'NEGOTIABLE';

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
  city: string;
  websiteUrl?: string;
  description: string;
  isActive: boolean;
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
  location: string;
  budget: number;
  budgetMode: BudgetMode;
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
