import React from 'react';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { AdminOwnersClient } from '@/components/AdminOwnersClient';

export const dynamic = 'force-dynamic';

export default async function AdminOwnersPage() {
  const { owners } = await fetchAdminWorkspaceData();
  return <AdminOwnersClient initialOwners={owners} />;
}
