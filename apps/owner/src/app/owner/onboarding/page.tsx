import React from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@promo/supabase';
import { createServerSupabaseClient } from '@promo/supabase/server';
import {
  createSupabaseAdminClient,
  isOwnerPublisherProfileComplete,
  normalizePortalRole,
} from '@promo/supabase/admin';
import { OwnerGoogleOnboardingForm } from '@/components/OwnerGoogleOnboardingForm';

export const dynamic = 'force-dynamic';

export default async function OwnerGoogleOnboardingPage() {
  if (!isSupabaseConfigured()) {
    redirect('/owner/login');
  }

  const supabase = await createServerSupabaseClient();
  const admin = createSupabaseAdminClient();
  if (!supabase) {
    redirect('/owner/login');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect('/owner/login');
  }

  const lookupDb = admin ?? supabase;
  const [{ data: profileRow }, { data: pubRow }] = await Promise.all([
    lookupDb
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', user.id)
      .maybeSingle(),
    lookupDb
      .from('publisher_profiles')
      .select('organization_name, phone, city, account_status')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);

  if (normalizePortalRole(profileRow?.role) === 'ADMIN' || profileRow?.is_suspended) {
    redirect('/owner/login?error=unauthorized');
  }

  if (isOwnerPublisherProfileComplete(pubRow)) {
    redirect('/dashboard');
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName = String(meta.full_name ?? meta.name ?? '').trim();
  const initialFullName = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(rawName) ? rawName : '';

  return (
    <OwnerGoogleOnboardingForm
      email={user.email.trim().toLowerCase()}
      initialFullName={initialFullName}
    />
  );
}
