'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from './config';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedClient: SupabaseClient<any> | null = null;

/**
 * Lazily returns a browser Supabase client when public env vars are configured.
 * Returns null in safe UI Preview Mode so missing credentials never crash rendering.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createBrowserSupabaseClient(): SupabaseClient<any> | null {
  const { url, anonKey, isConfigured } = getSupabasePublicConfig();
  if (!isConfigured) {
    return null;
  }
  if (!cachedClient) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cachedClient = createBrowserClient<any>(url, anonKey);
  }
  return cachedClient;
}
