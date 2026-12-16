import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext } from '@/lib/supabase/auth-helpers';

const ALLOWED_BUCKETS = new Set(['avatars', 'verifications', 'campaign-briefs']);

export async function POST(request: Request) {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'verifications';

    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ error: 'Invalid storage bucket.' }, { status: 400 });
    }
    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 5MB.' }, { status: 400 });
    }

    const ext = (file.name.split('.').pop() || 'png').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const filePath = `${ctx.userId}/${Date.now()}.${ext || 'png'}`;

    const arrayBuffer = await file.arrayBuffer();
    const admin = createAdminClient();

    const { error } = await admin.storage
      .from(bucket)
      .upload(filePath, Buffer.from(arrayBuffer), {
        contentType: file.type || 'image/png',
        upsert: true,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: urlData } = admin.storage.from(bucket).getPublicUrl(filePath);
    return NextResponse.json({ url: urlData.publicUrl, path: filePath });
  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json({ error: 'Upload failed.' }, { status: 500 });
  }
}
