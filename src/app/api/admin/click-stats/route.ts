import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getClickMetrics } from '@/lib/ja/page-metrics';

export const dynamic = 'force-dynamic';

/**
 * SPEC-20261216-thumb-clicks: thumbnail clicks per content_id, for admins only.
 * middleware already answers 401 for /api/admin without a session; this checks again.
 */
export async function GET() {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!session) return NextResponse.json({ success: false }, { status: 401, headers });
  return NextResponse.json({ success: true, clicks: await getClickMetrics() }, { headers });
}
