import React from 'react';
import { fetchAdminOwnersPageData } from '@/lib/admin-queries';
import { AdminOwnersClient } from '@/components/AdminOwnersClient';

export const dynamic = 'force-dynamic';

export default async function AdminOwnersPage() {
  const owners = await fetchAdminOwnersPageData();
  return <AdminOwnersClient initialOwners={owners} />;
}
