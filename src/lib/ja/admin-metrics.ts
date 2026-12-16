import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import { getKoPageMetrics, type JaPageMetrics } from '@/lib/ja/page-metrics';

/**
 * SPEC-20261216-ko-public-restore: the Korean site is public again, so the Korean list bars
 * are rendered only for an admin session. Visitors get null and the pages render without bars.
 */
export async function getKoPageMetricsForAdmin(): Promise<JaPageMetrics | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return getKoPageMetrics();
}
