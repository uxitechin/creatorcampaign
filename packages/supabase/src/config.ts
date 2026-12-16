export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export const SUPABASE_DISCONNECTED_TITLE = 'Supabase Backend Disconnected (UI Preview Mode)';

export const SUPABASE_DISCONNECTED_MESSAGE =
  'Live authentication and database operations require NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Currently running in safe UI Preview Mode with local sample data.';

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig().isConfigured;
}
