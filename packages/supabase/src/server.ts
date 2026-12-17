import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabasePublicConfig } from './config';

/**
 * Creates a cookie-free stateless Supabase client for cacheable public reads (e.g. unstable_cache).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createStatelessPublicSupabaseClient(): SupabaseClient<any> | null {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) {
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a request-scoped SSR Supabase client when configured.
 * Returns null if Supabase env vars are missing (UI Preview Mode).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createServerSupabaseClient(): Promise<SupabaseClient<any> | null> {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) {
    return null;
  }

  const cookieStore = await cookies();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createServerClient<any>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Session refresh is handled in proxy.ts during requests.
        }
      },
    },
  });
}
