import { Profile, CreatorProfile } from '@/types';

/**
 * Calculates dynamic profile completion according to master spec:
 * Basic Details: 30%, Categories/Languages: 20%, Social Accounts: 30%, Collab Preferences: 20%
 */
export function calculateProfileCompletion(
  profile: Partial<Profile>,
  creator: Partial<CreatorProfile>
): number {
  let score = 0;

  if (profile.full_name) score += 8;
  if (profile.display_name) score += 7;
  if (profile.city) score += 7;
  if (profile.bio && profile.bio.length > 20) score += 8;

  if (creator.categories && creator.categories.length > 0) score += 10;
  if (creator.languages && creator.languages.length > 0) score += 10;

  const accountCount = creator.social_accounts?.length || 0;
  if (accountCount >= 1) score += 20;
  if (accountCount >= 2) score += 10;

  if ((creator.expected_price_min || 0) > 0) score += 10;
  if (creator.contact_preferences) score += 10;

  return Math.min(100, score);
}
