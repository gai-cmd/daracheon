import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ga4JaPageMetricsReport } from '@/lib/ga4';

/**
 * SPEC-20261215-ja-view-bar — 일본어판 경로별 지표 헬퍼.
 * AC-1 경로 정규화·합산, AC-2 비율, AC-4 캐시, AC-5 실패 처리, AC-6 실패 쿨다운.
 * GA4 모듈은 mock 하고, unstable_cache 는 TTL 을 지키는 가짜로 바꾼다(실패는 저장하지 않음).
 */

const h = vi.hoisted(() => ({
  ready: true,
  fetchJaPageMetrics: vi.fn(),
  cacheStore: new Map<string, { value: unknown; expiresAt: number }>(),
  cacheCalls: [] as { keyParts: string[]; options: unknown }[],
  // Next's real behaviour for an expired entry: return the stale value and
  // revalidate in the background, swallowing the error (unstable-cache.js).
  staleWhileRevalidate: false,
  pending: [] as Promise<unknown>[],
}));

vi.mock('@/lib/ga4', () => ({
  getGa4Config: () => ({ ready: h.ready }),
  fetchJaPageMetrics: (...args: unknown[]) => h.fetchJaPageMetrics(...args),
}));

vi.mock('next/cache', () => ({
  unstable_cache:
    <T>(fn: () => Promise<T>, keyParts: string[], options: { revalidate?: number }) =>
    async (): Promise<T> => {
      h.cacheCalls.push({ keyParts, options });
      const key = JSON.stringify(keyParts);
      const hit = h.cacheStore.get(key);
      if (hit && hit.expiresAt > Date.now()) return hit.value as T;
      if (hit && h.staleWhileRevalidate) {
        h.pending.push(
          fn().then(
            (value) => h.cacheStore.set(key, { value, expiresAt: Date.now() + (options.revalidate ?? 0) * 1000 }),
            () => undefined,
          ),
        );
        return hit.value as T;
      }
      const value = await fn(); // a throw stores nothing
      h.cacheStore.set(key, { value, expiresAt: Date.now() + (options.revalidate ?? 0) * 1000 });
      return value;
    },
}));

const SAMPLE: Ga4JaPageMetricsReport = {
  pageViews: {
    last30: [
      { path: '/ja/blog/a/', value: 10 },
      { path: '/ja/blog/a?utm_source=x', value: 5 },
      { path: '/ja/products/b', value: 4 },
    ],
    sinceLaunch: [
      { path: '/ja/blog/a', value: 30 },
      { path: '/ja/products/b', value: 6 },
    ],
  },
  aiSessions: {
    last30: [{ path: '/ja/blog/a', value: 2 }],
    sinceLaunch: [
      { path: '/ja/blog/a', value: 3 },
      { path: '/ja/blog/only-ai', value: 1 },
    ],
  },
};

async function load() {
  vi.resetModules();
  return import('@/lib/ja/page-metrics');
}

const MIN = 60_000;
let infoSpy: ReturnType<typeof vi.spyOn>;
let warnSpy: ReturnType<typeof vi.spyOn>;
let globalFetch: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-15T00:00:00Z') });
  h.ready = true;
  h.fetchJaPageMetrics.mockReset();
  h.cacheStore.clear();
  h.cacheCalls.length = 0;
  h.staleWhileRevalidate = false;
  h.pending.length = 0;
  infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  globalFetch = vi.fn();
  vi.stubGlobal('fetch', globalFetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('normalizeGaPath and toMetricMap (AC-1)', () => {
  it('drops query, hash and trailing slash', async () => {
    const { normalizeGaPath } = await load();
    expect(normalizeGaPath('/ja/blog/x/?a=1#h')).toBe('/ja/blog/x');
    expect(normalizeGaPath('/ja/blog/x#h?a=1')).toBe('/ja/blog/x');
    expect(normalizeGaPath('/ja/blog/x//')).toBe('/ja/blog/x');
    expect(normalizeGaPath('/')).toBe('/');
    expect(normalizeGaPath('')).toBe('');
  });

  it('decodes percent-encoding and keeps malformed input as is', async () => {
    const { normalizeGaPath } = await load();
    expect(normalizeGaPath('/ja/blog/%E6%B2%88%E9%A6%99')).toBe('/ja/blog/沈香');
    expect(normalizeGaPath('/ja/blog/%E0%A4%A/')).toBe('/ja/blog/%E0%A4%A');
  });

  it('sums values whose paths normalize to the same path', async () => {
    const { toMetricMap } = await load();
    expect(toMetricMap(SAMPLE)).toEqual({
      '/ja/blog/a': { pv30: 15, ai30: 2, pvAll: 30, aiAll: 3 },
      '/ja/products/b': { pv30: 4, ai30: 0, pvAll: 6, aiAll: 0 },
      '/ja/blog/only-ai': { pv30: 0, ai30: 0, pvAll: 0, aiAll: 1 },
    });
  });
});

describe('toRatios and rescale (AC-2)', () => {
  it('divides by the largest value', async () => {
    const { toRatios } = await load();
    expect(toRatios({ a: 5, b: 10, c: 0 })).toEqual({ a: 0.5, b: 1, c: 0 });
  });

  it('gives 0 everywhere when every value is 0, and {} for no values', async () => {
    const { toRatios } = await load();
    expect(toRatios({ a: 0, b: 0 })).toEqual({ a: 0, b: 0 });
    expect(toRatios({})).toEqual({});
  });

  it('rescale over a filtered list equals toRatios over the raw values of that list', async () => {
    const { toRatios, rescale } = await load();
    const all = { a: 40, b: 10, c: 5, d: 0 };
    const filtered = ['b', 'c', 'd'];
    expect(rescale(all, filtered)).toEqual(toRatios({ b: 10, c: 5, d: 0 }));
    expect(rescale(all, filtered)).toEqual({ b: 1, c: 0.5, d: 0 });
    expect(rescale(all, ['missing', 'c'])).toEqual({ missing: 0, c: 1 });
  });
});

describe('getJaPageMetrics cache (AC-4)', () => {
  it('calls GA4 once within the TTL window and again after it', async () => {
    const { getJaPageMetrics, AI_SOURCE_PATTERN, JA_METRICS_SINCE } = await load();
    h.fetchJaPageMetrics.mockResolvedValue(SAMPLE);

    for (let i = 0; i < 50; i++) {
      const r = await getJaPageMetrics();
      expect(r?.['/ja/blog/a']).toEqual({ pv30: 15, ai30: 2, pvAll: 30, aiAll: 3 });
      if (i < 49) vi.advanceTimersByTime(72_000); // 49 steps = 58.8 min
    }
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(1);
    expect(h.fetchJaPageMetrics).toHaveBeenCalledWith({
      prefix: '/ja/',
      since: JA_METRICS_SINCE,
      aiSourcePattern: AI_SOURCE_PATTERN,
      limit: 1000,
    });
    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(infoSpy).toHaveBeenCalledWith('[ga4] ja page metrics fetched');

    vi.setSystemTime(new Date('2026-12-15T01:01:00Z'));
    await getJaPageMetrics();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);

    expect(h.cacheCalls.length).toBeGreaterThan(0);
    for (const c of h.cacheCalls) {
      expect(c.keyParts).toEqual(['ga4', 'ja-page-metrics', 'v1']);
      expect(c.options).toEqual({ revalidate: 3600, tags: ['ga4:ja-page-metrics'] });
    }
  });
});

describe('getJaPageMetrics failures (AC-5)', () => {
  it('returns null without fetching when GA4 is not configured', async () => {
    h.ready = false;
    const { getJaPageMetrics } = await load();
    expect(await getJaPageMetrics()).toBeNull();
    expect(h.fetchJaPageMetrics).not.toHaveBeenCalled();
    expect(globalFetch).not.toHaveBeenCalled();
  });

  it('returns null on a rejected fetch, does not throw and caches nothing', async () => {
    const { getJaPageMetrics } = await load();
    h.fetchJaPageMetrics.mockRejectedValue(new Error('HTTP 429'));
    await expect(getJaPageMetrics()).resolves.toBeNull();
    expect(h.cacheStore.size).toBe(0);
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('times out at 3 s, not before, and caches nothing', async () => {
    const { getJaPageMetrics } = await load();
    h.fetchJaPageMetrics.mockReturnValue(new Promise(() => {}));
    let settled = false;
    let result: unknown = 'pending';
    const p = getJaPageMetrics().then((r) => {
      settled = true;
      result = r;
    });
    await vi.advanceTimersByTimeAsync(2_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await p;
    expect(settled).toBe(true);
    expect(result).toBeNull();
    expect(h.cacheStore.size).toBe(0);
  });

  it('returns data when GA4 answers just inside 3 s', async () => {
    const { getJaPageMetrics } = await load();
    h.fetchJaPageMetrics.mockReturnValue(new Promise((res) => setTimeout(() => res(SAMPLE), 2_999)));
    const p = getJaPageMetrics();
    await vi.advanceTimersByTimeAsync(2_999);
    expect((await p)?.['/ja/products/b']).toEqual({ pv30: 4, ai30: 0, pvAll: 6, aiAll: 0 });
  });
});

describe('getJaPageMetrics failure cooldown (AC-6)', () => {
  it('skips GA4 for 5 minutes after a failure, then tries again', async () => {
    const { getJaPageMetrics } = await load();
    h.fetchJaPageMetrics.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(SAMPLE);

    expect(await getJaPageMetrics()).toBeNull();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(4 * MIN + 59_000);
    expect(await getJaPageMetrics()).toBeNull();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1_000);
    const r = await getJaPageMetrics();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);
    expect(r?.['/ja/blog/a']?.pv30).toBe(15);
  });
});

describe('getJaPageMetrics cooldown on background revalidation (REQ-7)', () => {
  it('does not call GA4 again within 5 minutes when a stale-entry revalidation fails', async () => {
    const { getJaPageMetrics } = await load();
    h.staleWhileRevalidate = true;
    h.fetchJaPageMetrics.mockResolvedValueOnce(SAMPLE).mockRejectedValue(new Error('quota'));

    expect(await getJaPageMetrics()).not.toBeNull();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(61 * MIN);
    await getJaPageMetrics(); // stale value, background revalidation fails
    await Promise.all(h.pending);
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(MIN);
    await getJaPageMetrics();
    await Promise.all(h.pending);
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(5 * MIN);
    await getJaPageMetrics();
    await Promise.all(h.pending);
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(3);
  });
});

describe('getKoPageMetrics (SPEC-20261216-ko-view-bar AC-1)', () => {
  it('reads every path from KO_METRICS_SINCE under its own cache key, apart from /ja', async () => {
    const { getKoPageMetrics, getJaPageMetrics, AI_SOURCE_PATTERN, KO_METRICS_SINCE } = await load();
    h.fetchJaPageMetrics.mockResolvedValue(SAMPLE);
    expect((await getKoPageMetrics())?.['/ja/blog/a']).toEqual({ pv30: 15, ai30: 2, pvAll: 30, aiAll: 3 });
    expect(h.fetchJaPageMetrics).toHaveBeenCalledWith({
      prefix: '/',
      since: KO_METRICS_SINCE,
      aiSourcePattern: AI_SOURCE_PATTERN,
      limit: 20000,
    });
    expect(h.cacheCalls[0]).toEqual({
      keyParts: ['ga4', 'ko-page-metrics', 'v1'],
      options: { revalidate: 3600, tags: ['ga4:ko-page-metrics'] },
    });
    await getJaPageMetrics();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);
    expect(infoSpy).toHaveBeenCalledWith('[ga4] ko page metrics fetched');
  });

  it('a Korean failure does not switch off the Japanese metrics (per-source cooldown)', async () => {
    const { getKoPageMetrics, getJaPageMetrics } = await load();
    h.fetchJaPageMetrics.mockResolvedValueOnce(SAMPLE); // ja warms its cache
    expect(await getJaPageMetrics()).not.toBeNull();
    h.fetchJaPageMetrics.mockRejectedValueOnce(new Error('ko timeout'));
    expect(await getKoPageMetrics()).toBeNull();
    expect(await getJaPageMetrics()).not.toBeNull();
    expect(h.fetchJaPageMetrics).toHaveBeenCalledTimes(2);
  });

  it('returns null on GA4 failure', async () => {
    const { getKoPageMetrics } = await load();
    h.fetchJaPageMetrics.mockRejectedValue(new Error('HTTP 429'));
    await expect(getKoPageMetrics()).resolves.toBeNull();
  });
});
