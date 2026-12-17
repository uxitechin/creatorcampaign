import React from 'react';
import { fetchOwnerSettingsData } from '@/lib/owner-queries';
import { OwnerSettingsClient } from '@/components/OwnerSettingsClient';

export const dynamic = 'force-dynamic';

export default async function OwnerSettingsPage() {
  const { owner } = await fetchOwnerSettingsData();
  return <OwnerSettingsClient initialOwner={owner} />;
}
