import React from 'react';
import { fetchAdminWorkspaceData } from '@/lib/admin-queries';
import { AdminSettingsClient } from '@/components/AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { settings, categories } = await fetchAdminWorkspaceData();
  return <AdminSettingsClient initialSettings={settings} initialCategories={categories} />;
}
