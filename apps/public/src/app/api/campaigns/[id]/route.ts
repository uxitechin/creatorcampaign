import { NextResponse } from 'next/server';
import { fetchPublicCampaignById } from '@/lib/public-queries';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { connected, campaign } = await fetchPublicCampaignById(id);

    if (!campaign) {
      return NextResponse.json({ ok: false, error: 'Campaign not found.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, connected, campaign });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to load campaign details.' },
      { status: 500 }
    );
  }
}
