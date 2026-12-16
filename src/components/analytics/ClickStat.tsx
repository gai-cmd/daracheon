'use client';

import { useEffect, useState } from 'react';
import { normTrackId } from '@/components/analytics/ClickTracker';
import { deniedRecently, markDenied } from '@/components/layout/AdminPageSummary';

/**
 * SPEC-20261216-thumb-clicks: an admin-only line under a tracked thumbnail with its
 * 30-day and cumulative clicks. Visitors get 401 once and then the shared 10-minute wait.
 */

export interface ClickMetric {
  c30: number;
  cAll: number;
}
type ClickMap = Record<string, ClickMetric>;

let loaded: Promise<ClickMap | null> | null = null;

/** For tests: forget the per-page clicks. */
export function resetClickCache(): void {
  loaded = null;
}

/** One request per page load; a failure is not kept, so the next page tries again. */
export function loadClicks(): Promise<ClickMap | null> {
  if (deniedRecently()) return Promise.resolve(null);
  if (loaded) return loaded;
  const p = fetch('/api/admin/click-stats', { cache: 'no-store' })
    .then(async (r) => {
      if (r.status === 401 || r.status === 403) {
        markDenied();
        return null;
      }
      if (!r.ok) return null;
      const d = (await r.json()) as { clicks?: ClickMap | null };
      return d?.clicks ?? null;
    })
    .catch(() => null)
    .then((m) => {
      if (!m) loaded = null;
      return m;
    });
  loaded = p;
  return p;
}

const fmt = (n: number) => n.toLocaleString('en-US');

/** Japanese pages (ids starting with `ja:`) get the Japanese wording, as the page pill does. */
export function clickLabel(id: string, m: ClickMetric): string {
  return id.startsWith('ja:')
    ? `クリック 30日 ${fmt(m.c30)} · 累計 ${fmt(m.cAll)}`
    : `클릭 30일 ${fmt(m.c30)} · 누적 ${fmt(m.cAll)}`;
}

export default function ClickStat({ id }: { id: string }) {
  const [map, setMap] = useState<ClickMap | null>(null);
  useEffect(() => {
    let live = true;
    loadClicks().then((m) => {
      if (live) setMap(m);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!map) return null;
  const m = map[normTrackId(id)] ?? { c30: 0, cAll: 0 };
  return (
    <span
      data-click-stat={id}
      style={{
        display: 'block',
        marginTop: 4,
        fontSize: 11,
        lineHeight: 1.4,
        letterSpacing: '0.02em',
        color: '#c9a84c',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }}
    >
      {clickLabel(id, m)}
    </span>
  );
}
