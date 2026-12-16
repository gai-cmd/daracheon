import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getKoPageMetrics, normalizeGaPath } from '@/lib/ja/page-metrics';

export const dynamic = 'force-dynamic';

/**
 * SPEC-20261216-ko-view-bar: one Korean page's own GA4 metric, for admins only.
 * Returns a single path's numbers so the site-wide map never reaches a page payload.
 * middleware already answers 401 for /api/admin without a session; this checks again.
 */
export async function GET(request: NextRequest) {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!session) return NextResponse.json({ success: false }, { status: 401, headers });
  const raw = request.nextUrl.searchParams.get('path') ?? '';
  if (!raw.startsWith('/') || raw.length > 512) {
    return NextResponse.json({ success: false }, { status: 400, headers });
  }
  const metrics = await getKoPageMetrics();
  const metric = metrics ? (metrics[normalizeGaPath(raw)] ?? { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 }) : null;
  return NextResponse.json({ success: true, metric }, { headers });
}
