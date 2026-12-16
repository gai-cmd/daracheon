'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { JaPageMetric } from '@/lib/ja/page-metrics';
import { PageStatPill, isKoStatPath, pagePathKey } from '@/app/ja/_components/PageStat';
import { deniedRecently, markDenied } from '@/components/layout/AdminPageSummary';

/**
 * SPEC-20261216-ko-view-bar: the current Korean page's own 30-day views and AI referrals.
 * Asks the admin-only /api/admin/page-stat for this path; without an admin session it gets 401
 * and renders nothing, so visitors on the open Korean paths (/auth, /scan, ...) see no pill.
 */
export default function KoPageStat() {
  const pathname = usePathname();
  const key = pathname ? pagePathKey(pathname) : null;
  const active = key !== null && isKoStatPath(key);
  const [state, setState] = useState<{ key: string; m: JaPageMetric } | null>(null);

  useEffect(() => {
    // The Korean site is public (SPEC-20261216-ko-public-restore): visitors get 401 once,
    // then the tab skips the call for the deny window instead of asking on every page.
    if (!active || key === null || deniedRecently()) return;
    const ctrl = new AbortController();
    fetch(`/api/admin/page-stat?path=${encodeURIComponent(key)}`, { signal: ctrl.signal, cache: 'no-store' })
      .then((r) => {
        if (r.status === 401 || r.status === 403) markDenied();
        return r.ok ? r.json() : null;
      })
      .then((d: { metric?: JaPageMetric | null } | null) => {
        if (d?.metric) setState({ key, m: d.metric });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [active, key]);

  if (!active || !state || state.key !== key) return null;
  return <PageStatPill m={state.m} locale="ko" />;
}
