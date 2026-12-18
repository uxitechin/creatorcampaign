import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isOwnerPublisherProfileComplete, normalizePortalRole } from '@promo/supabase/admin';

type ActiveOwnerResetLookup =
  | { ok: true; user: User; email: string }
  | { ok: false; status: number; code: string; error: string };

const NOT_FOUND_ERROR = 'No active Business Owner account found for this email address.';

export async function lookupActiveOwnerForReset(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: SupabaseClient<any>,
  rawEmail: string
): Promise<ActiveOwnerResetLookup> {
  const email = rawEmail.trim().toLowerCase();

  const { data: profileRow, error: profileErr } = await admin
    .from('profiles')
    .select('id, email, role, is_active, is_suspended')
    .eq('email', email)
    .maybeSingle();

  if (profileErr || !profileRow) {
    return { ok: false, status: 404, code: 'ACCOUNT_NOT_FOUND', error: NOT_FOUND_ERROR };
  }

  const normalizedRole = normalizePortalRole(profileRow.role);
  if (normalizedRole === 'ADMIN') {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      error: 'Administrator accounts must use admin recovery.',
    };
  }

  if (
    normalizedRole !== 'OWNER' ||
    profileRow.is_suspended ||
    profileRow.is_active === false
  ) {
    return { ok: false, status: 404, code: 'ACCOUNT_NOT_FOUND', error: NOT_FOUND_ERROR };
  }

  const [{ data: pubRow }, { data: authLookup, error: authErr }] = await Promise.all([
    admin
      .from('publisher_profiles')
      .select('id, organization_name, phone, city, account_status')
      .eq('user_id', profileRow.id)
      .maybeSingle(),
    admin.auth.admin.getUserById(String(profileRow.id)),
  ]);

  if (!isOwnerPublisherProfileComplete(pubRow) || authErr || !authLookup?.user) {
    return { ok: false, status: 404, code: 'ACCOUNT_NOT_FOUND', error: NOT_FOUND_ERROR };
  }

  return {
    ok: true,
    user: authLookup.user,
    email: String(authLookup.user.email ?? profileRow.email ?? email).toLowerCase(),
  };
}
