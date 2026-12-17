import { z } from 'zod';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  });

export const influencerApplicationSchema = z
  .object({
    campaignId: z.string().min(1, 'Campaign ID is required'),
    budgetMode: z.enum(['FIXED', 'NEGOTIABLE']),
    campaignBudget: z.number().nonnegative(),
    fullName: z.string().trim().min(2, 'Full name is required'),
    mobileNumber: z
      .string()
      .trim()
      .min(8, 'Enter a valid mobile number')
      .max(20, 'Mobile number is too long'),
    email: z.string().trim().email('Enter a valid email address'),
    location: z.string().trim().min(2, 'Location is required'),
    instagramUrl: optionalUrlSchema,
    instagramFollowers: z.number().int().min(0, 'Followers cannot be negative'),
    youtubeUrl: optionalUrlSchema,
    youtubeSubscribers: z.number().int().min(0, 'Subscribers cannot be negative'),
    otherSocialLinks: z.string().trim().max(500),
    expectedCharges: z.number().min(0).nullable().optional(),
    budgetAccepted: z.boolean(),
    availability: z.string().trim().min(2, 'Availability is required'),
    preferredTimings: z.string().trim().min(2, 'Preferred timings are required'),
    additionalNotes: z.string().trim().max(1000),
  })
  .superRefine((data, ctx) => {
    const hasSocial =
      data.instagramUrl.trim().length > 0 ||
      data.youtubeUrl.trim().length > 0 ||
      data.otherSocialLinks.trim().length > 0;
    if (!hasSocial) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['instagramUrl'],
        message: 'Provide at least one social media profile URL.',
      });
    }
    if (data.budgetMode === 'FIXED' && !data.budgetAccepted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['budgetAccepted'],
        message: 'You must explicitly accept the fixed campaign budget.',
      });
    }
    if (data.budgetMode === 'NEGOTIABLE' && (data.expectedCharges === null || data.expectedCharges === undefined || data.expectedCharges <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expectedCharges'],
        message: 'Enter your expected charges for this negotiable campaign.',
      });
    }
  });

export const createCampaignSchema = z.object({
  title: z.string().trim().min(4, 'Campaign title must be at least 4 characters'),
  businessName: z.string().trim().min(2, 'Business name is required'),
  category: z.string().trim().min(2, 'Promotion category is required'),
  description: z.string().trim().min(15, 'Provide a clear campaign description (min 15 chars)'),
  platform: z.enum(['INSTAGRAM', 'YOUTUBE', 'BOTH', 'OTHER']),
  promotionType: z.enum(['PAID', 'BARTER', 'HYBRID']),
  location: z.string().trim().min(2, 'Location is required'),
  budget: z.number().min(0, 'Budget cannot be negative'),
  budgetMode: z.enum(['FIXED', 'NEGOTIABLE']),
  requiredInfluencerCount: z.number().int().min(1, 'At least 1 influencer slot is required'),
  startDate: z.string().min(1, 'Start date is required'),
  applicationDeadline: z.string().min(1, 'Application deadline is required'),
  requiredTimings: z.string().trim().min(2, 'Required timings are required'),
  specialInstructions: z.string().trim(),
  additionalInformation: z.string().trim(),
});

export const ownerLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const ownerRegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name is required')
      .max(80, 'Full name is too long')
      .regex(/^[A-Za-z][A-Za-z\s.'-]{1,79}$/, 'Enter a valid full name using letters and spaces'),
    businessName: z.string().trim().min(2, 'Business name is required').max(120, 'Business name is too long'),
    businessType: z.enum(['BRAND', 'AGENCY', 'COORDINATOR']),
    city: z.string().trim().min(2, 'City is required').max(80, 'City name is too long'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Enter a valid work email'),
    phone: z
      .string()
      .trim()
      .refine(
        (val) => {
          const compact = val.replace(/[\s()-]/g, '');
          return /^(?:\+91)?[6-9]\d{9}$/.test(compact) || /^\+[1-9]\d{7,14}$/.test(compact);
        },
        { message: 'Enter a valid 10-digit Indian mobile number (e.g. +91 98490 11223)' }
      ),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  });

export const ownerVerifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid work email'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, 'Enter the full numeric verification code'),
});

export const ownerResendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid work email'),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid administrator email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const contactFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  subject: z.string().trim().min(3, 'Subject is required'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required'),
  description: z.string().trim().min(4, 'Description is required'),
});

export const ownerProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(25),
  city: z.string().trim().min(2, 'City is required').max(80),
  businessName: z.string().trim().min(2, 'Business name is required').max(140),
  businessType: z.enum(['BRAND', 'AGENCY', 'COORDINATOR']),
  websiteUrl: optionalUrlSchema.optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
});

export const adminProvisionOwnerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  businessName: z.string().trim().min(2, 'Business name is required'),
  businessType: z.enum(['BRAND', 'AGENCY', 'COORDINATOR']),
  phone: z.string().trim().min(7, 'Phone number is required').max(25),
  city: z.string().trim().min(2, 'City is required').max(80),
});

export const platformSettingsSchema = z.object({
  platformName: z.string().trim().min(2, 'Platform name is required').max(100),
  requireCampaignApproval: z.boolean(),
  allowOwnerRegistration: z.boolean(),
  maintenanceMode: z.boolean(),
  minCampaignBudget: z.number().min(0, 'Minimum budget cannot be negative').max(10_000_000),
  supportEmail: z.string().trim().email('Valid support email is required'),
});
