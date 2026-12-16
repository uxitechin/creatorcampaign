import { NextResponse } from 'next/server';
import { fetchPublicMarketplaceData } from '@/lib/public-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await fetchPublicMarketplaceData();
    return NextResponse.json({
      ok: true,
      connected: data.connected,
      campaigns: data.campaigns,
      categories: data.categories,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to load published campaigns.' },
      { status: 500 }
    );
  }
}
