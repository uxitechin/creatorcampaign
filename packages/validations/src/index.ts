import { z } from 'zod';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/i.test(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  });

export const requirementInputTypeSchema = z.enum([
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

export const campaignRequirementSchema = z
  .object({
    id: z.string().optional(),
    title: z
      .string()
      .trim()
      .min(2, 'Requirement title must be at least 2 characters')
      .max(120, 'Requirement title is too long'),
    description: z.string().trim().max(250, 'Description is too long').optional().default(''),
    inputType: requirementInputTypeSchema,
    options: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
    isRequired: z.boolean().default(true),
    displayOrder: z.number().int().min(0).default(0),
  })
  .superRefine((req, ctx) => {
    if (req.inputType === 'SINGLE_SELECT' || req.inputType === 'MULTI_SELECT') {
      const cleanOptions = Array.from(new Set(req.options.map((o) => o.trim()).filter(Boolean)));
      if (cleanOptions.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: `Add at least 2 distinct options for "${req.title || 'this select field'}".`,
        });
      }
    }
  });

function isValidCalendarDateString(raw: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export interface DynamicRequirementSpec {
  id: string;
  title: string;
  description?: string;
  inputType: z.infer<typeof requirementInputTypeSchema>;
  options?: string[];
  isRequired: boolean;
}

export function validateDynamicRequirementAnswers(
  requirements: DynamicRequirementSpec[],
  rawAnswers: Record<string, unknown>
): {
  valid: boolean;
  errorsById: Record<string, string>;
  structuredAnswers: Array<{
    requirementId: string;
    title: string;
    description: string;
    inputType: z.infer<typeof requirementInputTypeSchema>;
    options: string[];
    isRequired: boolean;
    value: string | string[] | number | boolean | null;
  }>;
} {
  const errorsById: Record<string, string> = {};
  const structuredAnswers: Array<{
    requirementId: string;
    title: string;
    description: string;
    inputType: z.infer<typeof requirementInputTypeSchema>;
    options: string[];
    isRequired: boolean;
    value: string | string[] | number | boolean | null;
  }> = [];

  for (const req of requirements) {
    const rawVal = rawAnswers[req.id];
    const cleanOptions = (req.options ?? []).map((o) => o.trim()).filter(Boolean);

    if (req.inputType === 'MULTI_SELECT') {
      const arr = Array.isArray(rawVal)
        ? rawVal.map((item) => String(item).trim()).filter(Boolean)
        : [];
      if (req.isRequired && arr.length === 0) {
        errorsById[req.id] = `${req.title} requires at least one selection.`;
      } else if (arr.some((item) => !cleanOptions.includes(item))) {
        errorsById[req.id] = `Select valid options for ${req.title}.`;
      }
      structuredAnswers.push({
        requirementId: req.id,
        title: req.title,
        description: req.description ?? '',
        inputType: req.inputType,
        options: cleanOptions,
        isRequired: req.isRequired,
        value: arr,
      });
      continue;
    }

    const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();

    if (req.isRequired && !strVal) {
      errorsById[req.id] = `${req.title} is required.`;
      structuredAnswers.push({
        requirementId: req.id,
        title: req.title,
        description: req.description ?? '',
        inputType: req.inputType,
        options: cleanOptions,
        isRequired: req.isRequired,
        value: null,
      });
      continue;
    }

    if (!strVal) {
      structuredAnswers.push({
        requirementId: req.id,
        title: req.title,
        description: req.description ?? '',
        inputType: req.inputType,
        options: cleanOptions,
        isRequired: req.isRequired,
        value: null,
      });
      continue;
    }

    let finalValue: string | number | boolean = strVal;

    switch (req.inputType) {
      case 'NUMBER': {
        const num = Number(strVal);
        if (!Number.isFinite(num) || num < 0) {
          errorsById[req.id] = `Enter a valid numeric value for ${req.title}.`;
        } else {
          finalValue = num;
        }
        break;
      }
      case 'EMAIL': {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
          errorsById[req.id] = `Enter a valid email address for ${req.title}.`;
        } else {
          finalValue = strVal.toLowerCase();
        }
        break;
      }
      case 'PHONE': {
        const digits = strVal.replace(/[\s()+-]/g, '');
        if (!/^\d{8,15}$/.test(digits)) {
          errorsById[req.id] = `Enter a valid phone number for ${req.title}.`;
        }
        break;
      }
      case 'URL': {
        if (!/^https?:\/\/.+/i.test(strVal)) {
          errorsById[req.id] = `Enter a valid URL starting with http:// or https:// for ${req.title}.`;
        }
        break;
      }
      case 'YES_NO': {
        const norm = strVal.toLowerCase();
        if (norm !== 'yes' && norm !== 'no') {
          errorsById[req.id] = `Select Yes or No for ${req.title}.`;
        } else {
          finalValue = norm === 'yes' ? 'Yes' : 'No';
        }
        break;
      }
      case 'SINGLE_SELECT': {
        if (!cleanOptions.includes(strVal)) {
          errorsById[req.id] = `Choose a valid option for ${req.title}.`;
        }
        break;
      }
      case 'DATE': {
        if (!isValidCalendarDateString(strVal)) {
          errorsById[req.id] = `Enter a valid date for ${req.title}.`;
        }
        break;
      }
      case 'SHORT_TEXT': {
        if (strVal.length > 300) {
          errorsById[req.id] = `${req.title} must be under 300 characters.`;
        }
        break;
      }
      case 'LONG_TEXT': {
        if (strVal.length > 2000) {
          errorsById[req.id] = `${req.title} must be under 2000 characters.`;
        }
        break;
      }
    }

    structuredAnswers.push({
      requirementId: req.id,
      title: req.title,
      description: req.description ?? '',
      inputType: req.inputType,
      options: cleanOptions,
      isRequired: req.isRequired,
      value: finalValue,
    });
  }

  return {
    valid: Object.keys(errorsById).length === 0,
    errorsById,
    structuredAnswers,
  };
}

export const influencerApplicationSchema = z
  .object({
    campaignId: z.string().min(1, 'Campaign ID is required'),
    platform: z.enum(['INSTAGRAM', 'YOUTUBE', 'BOTH', 'OTHER']).optional().default('INSTAGRAM'),
    budgetMode: z.enum(['FIXED', 'NEGOTIABLE', 'PROFILE_BASED']),
    campaignBudget: z.number().nonnegative(),
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    mobileNumber: z
      .string()
      .trim()
      .refine(
        (val) => {
          const digits = val.replace(/[\s()+-]/g, '');
          return /^\d{8,15}$/.test(digits);
        },
        { message: 'Enter a valid mobile number (at least 8 digits)' }
      ),
    email: z
      .string()
      .trim()
      .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
        message: 'Enter a valid email address',
      })
      .optional()
      .default(''),
    location: z.string().trim().max(120).optional().default(''),
    instagramUrl: z
      .string()
      .trim()
      .min(1, 'Instagram Profile URL is required')
      .refine((val) => /^https?:\/\/.+/i.test(val), {
        message: 'Enter a valid Instagram URL starting with http:// or https://',
      }),
    instagramFollowers: z.number().int().min(0, 'Followers cannot be negative'),
    youtubeUrl: optionalUrlSchema.optional().default(''),
    youtubeSubscribers: z.number().int().min(0, 'Subscribers cannot be negative').default(0),
    otherSocialLinks: z.string().trim().max(500).optional().default(''),
    expectedCharges: z.number().min(0).nullable().optional(),
    budgetAccepted: z.boolean().default(false),
    availability: z.string().trim().max(200).optional().default(''),
    preferredTimings: z.string().trim().max(200).optional().default(''),
    additionalNotes: z.string().trim().max(1000).optional().default(''),
    customAnswers: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .superRefine((data, ctx) => {
    if (
      data.budgetMode === 'PROFILE_BASED' &&
      (data.platform === 'INSTAGRAM' || data.platform === 'BOTH') &&
      (!Number.isFinite(data.instagramFollowers) || data.instagramFollowers <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['instagramFollowers'],
        message: 'Enter your Instagram follower count for profile-based compensation review.',
      });
    }
    if (
      data.budgetMode === 'PROFILE_BASED' &&
      (data.platform === 'YOUTUBE' || data.platform === 'BOTH')
    ) {
      if (!data.youtubeUrl || !/^https?:\/\/.+/i.test(data.youtubeUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['youtubeUrl'],
          message: 'Enter your YouTube Channel URL for this campaign.',
        });
      }
      if (!Number.isFinite(data.youtubeSubscribers) || data.youtubeSubscribers <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['youtubeSubscribers'],
          message: 'Enter your YouTube subscriber count for profile-based compensation review.',
        });
      }
    }
    if (data.budgetMode === 'FIXED' && !data.budgetAccepted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['budgetAccepted'],
        message: 'You must explicitly accept the fixed campaign budget.',
      });
    }
    if (
      data.budgetMode === 'NEGOTIABLE' &&
      (data.expectedCharges === null || data.expectedCharges === undefined || data.expectedCharges <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expectedCharges'],
        message: 'Enter your expected charges for this negotiable campaign.',
      });
    }
  });

export const createCampaignSchema = z
  .object({
    title: z.string().trim().min(4, 'Campaign title must be at least 4 characters'),
    businessName: z.string().trim().min(2, 'Business name is required'),
    category: z.string().trim().min(2, 'Promotion category is required'),
    description: z.string().trim().min(15, 'Provide a clear campaign description (min 15 chars)'),
    platform: z.enum(['INSTAGRAM', 'YOUTUBE', 'BOTH', 'OTHER']),
    promotionType: z.enum(['PAID', 'BARTER', 'PRODUCT', 'CUSTOM']),
    customPromotionType: z.string().trim().max(80).optional().default(''),
    location: z.string().trim().min(2, 'Location is required'),
    budget: z.number().min(0, 'Budget cannot be negative'),
    budgetMax: z.number().min(0, 'Max budget cannot be negative').nullable().optional(),
    budgetMode: z.enum(['FIXED', 'NEGOTIABLE', 'PROFILE_BASED']),
    requiredInfluencerCount: z.number().int().min(1, 'At least 1 influencer slot is required'),
    startDate: z.string().min(1, 'Start date is required'),
    applicationDeadline: z.string().min(1, 'Application deadline is required'),
    requiredTimings: z.string().trim().min(2, 'Required timings are required'),
    specialInstructions: z.string().trim().optional().default(''),
    additionalInformation: z.string().trim().optional().default(''),
    requirements: z.array(campaignRequirementSchema).max(30).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.promotionType === 'CUSTOM' && data.customPromotionType.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customPromotionType'],
        message: 'Specify your custom promotion type (e.g. Event Invitation, Product Review).',
      });
    }
    if (data.budgetMode === 'FIXED' && data.budget <= 0 && data.promotionType === 'PAID') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['budget'],
        message: 'Enter a valid fixed budget amount.',
      });
    }
    if (
      data.budgetMode === 'NEGOTIABLE' &&
      data.budgetMax !== null &&
      data.budgetMax !== undefined &&
      data.budgetMax > 0 &&
      data.budgetMax < data.budget
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['budgetMax'],
        message: 'Maximum indicative budget cannot be lower than starting budget.',
      });
    }
  });

export const ownerLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const ownerStep1Schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name is required')
    .max(80, 'Full name is too long')
    .regex(/^[A-Za-z][A-Za-z\s.'-]{1,79}$/, 'Enter a valid full name using letters and spaces'),
  businessName: z
    .string()
    .trim()
    .min(2, 'Business name is required')
    .max(120, 'Business name is too long'),
  businessType: z.enum(['BRAND', 'AGENCY', 'COORDINATOR']),
  addressLine1: z
    .string()
    .trim()
    .min(4, 'Business address is required')
    .max(160, 'Business address is too long'),
  addressLine2: z.string().trim().max(160, 'Address line 2 is too long').optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80, 'City name is too long'),
  state: z.string().trim().min(2, 'State is required').max(80, 'State name is too long'),
  postalCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9\s-]{4,12}$/, 'Enter a valid PIN / Postal Code'),
  country: z.string().trim().min(2, 'Country is required').max(80, 'Country name is too long'),
  websiteUrl: optionalUrlSchema.optional().default(''),
  email: z.string().trim().toLowerCase().email('Enter a valid work email'),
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
});

export const ownerStep3PasswordSchema = z
  .object({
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

export const ownerRegisterSchema = ownerStep1Schema;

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
