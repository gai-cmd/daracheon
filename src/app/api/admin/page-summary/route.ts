import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getJaPageMetrics, getKoPageMetrics, summarizePages } from '@/lib/ja/page-metrics';

export const dynamic = 'force-dynamic';

/**
 * SPEC-20261216-page-summary: a locale's site total and top pages, for admins only.
 * middleware already answers 401 for /api/admin without a session; this checks again.
 */
export async function GET(request: NextRequest) {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!session) return NextResponse.json({ success: false }, { status: 401, headers });
  const locale = request.nextUrl.searchParams.get('locale');
  if (locale !== 'ja' && locale !== 'ko') {
    return NextResponse.json({ success: false }, { status: 400, headers });
  }
  const metrics = locale === 'ja' ? await getJaPageMetrics() : await getKoPageMetrics();
  const summary = metrics ? summarizePages(metrics, locale) : null;
  return NextResponse.json({ success: true, summary }, { headers });
}
