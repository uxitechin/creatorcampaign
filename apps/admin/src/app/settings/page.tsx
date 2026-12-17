import React from 'react';
import { fetchAdminSettingsPageData } from '@/lib/admin-queries';
import { AdminSettingsClient } from '@/components/AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { settings, categories } = await fetchAdminSettingsPageData();
  return <AdminSettingsClient initialSettings={settings} initialCategories={categories} />;
}
