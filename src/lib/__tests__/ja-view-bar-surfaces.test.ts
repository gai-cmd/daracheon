import { describe, expect, it } from 'vitest';
import { metricsByKey, viewBarsByKey } from '@/app/ja/_components/view-metrics';
import type { JaPageMetrics } from '@/lib/ja/page-metrics';

// SPEC-20261215-ja-view-bar REQ-1, REQ-2, REQ-10 — per-block bar metrics for the plan step 7 surfaces.
const metrics: JaPageMetrics = {
  '/ja/blog/a': { pv30: 5, ai30: 1, pvAll: 9, aiAll: 2 },
  '/ja/blog/b': { pv30: 10, ai30: 0, pvAll: 12, aiAll: 0 },
  '/ja/products/p': { pv30: 40, ai30: 4, pvAll: 50, aiAll: 6 },
};

describe('viewBarsByKey', () => {
  it('computes ratios over the given block only', () => {
    const bars = viewBarsByKey(
      [
        ['a', '/ja/blog/a'],
        ['b', '/ja/blog/b/'],
      ],
      metrics,
    );
    expect(bars).toEqual({
      a: { ratio: 0.5, pv30: 5, ai30: 1, pvAll: 9, aiAll: 2 },
      b: { ratio: 1, pv30: 10, ai30: 0, pvAll: 12, aiAll: 0 },
    });
  });

  it('gives zero metrics and an empty track to a card GA4 has no row for', () => {
    const bars = viewBarsByKey([['x', '/ja/blog/x?ref=1']], metrics);
    expect(bars).toEqual({ x: { ratio: 0, pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 } });
  });

  it('returns undefined when metrics are unavailable', () => {
    expect(viewBarsByKey([['a', '/ja/blog/a']], null)).toBeUndefined();
  });

  it('returns an empty object for an empty block', () => {
    expect(viewBarsByKey([], metrics)).toEqual({});
  });
});

describe('metricsByKey', () => {
  it('returns raw metrics keyed by key, copied so callers cannot mutate the shared map', () => {
    const raw = metricsByKey([['p', '/ja/products/p']], metrics);
    expect(raw).toEqual({ p: { pv30: 40, ai30: 4, pvAll: 50, aiAll: 6 } });
    raw!.p.pv30 = 0;
    expect(metrics['/ja/products/p'].pv30).toBe(40);
  });

  it('returns undefined when metrics are unavailable', () => {
    expect(metricsByKey([['p', '/ja/products/p']], null)).toBeUndefined();
  });
});

describe('PageStat path key (REQ-13)', () => {
  it('matches the server-side normalizeGaPath rule', async () => {
    const { pagePathKey } = await import('@/app/ja/_components/PageStat');
    const { normalizeGaPath } = await import('@/lib/ja/page-metrics');
    for (const p of ['/ja', '/ja/', '/ja/blog/a/', '/ja/blog/%E6%B2%88', '/ja/blog/%E0%A4%A', '/']) {
      expect(pagePathKey(p)).toBe(normalizeGaPath(p));
    }
  });
});
