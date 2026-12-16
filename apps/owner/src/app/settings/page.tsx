import React from 'react';
import { fetchOwnerWorkspaceData } from '@/lib/owner-queries';
import { OwnerSettingsClient } from '@/components/OwnerSettingsClient';

export const dynamic = 'force-dynamic';

export default async function OwnerSettingsPage() {
  const { owner } = await fetchOwnerWorkspaceData();
  return <OwnerSettingsClient initialOwner={owner} />;
}
