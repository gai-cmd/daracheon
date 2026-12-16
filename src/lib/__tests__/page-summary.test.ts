import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/** SPEC-20261216-page-summary AC-2..AC-4: admin-only site total and per-page list. */

const h = vi.hoisted(() => ({ cookie: undefined as string | undefined, ja: null as unknown, ko: null as unknown }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined) }),
}));
vi.mock('@/lib/ja/page-metrics', async (orig) => ({
  ...(await orig<typeof import('@/lib/ja/page-metrics')>()),
  getJaPageMetrics: async () => h.ja,
  getKoPageMetrics: async () => h.ko,
}));

import { GET } from '@/app/api/admin/page-summary/route';
import { createSessionToken } from '@/lib/auth';
import { SUMMARY_TOP, isSummaryPath, summarizePages } from '@/lib/ja/page-metrics';
import { DENY_TTL_MS, SUMMARY_TABS, loadSummary, resetSummaryCache, summaryLocale } from '@/components/layout/AdminPageSummary';
import { readFileSync } from 'node:fs';

const m = (pv30: number, pvAll: number, ai30 = 0, aiAll = 0) => ({ pv30, pvAll, ai30, aiAll });
const KO = {
  '/products': m(10, 100, 2, 5),
  '/': m(30, 300, 1, 1),
  '/blog/a': m(10, 200),
  '/ja/products': m(999, 999),
  '/admin/pages': m(500, 500),
  '/api/x': m(1, 1),
  '/partner': m(1, 1),
  '/console/a': m(1, 1),
};
const JA = { '/ja': m(5, 6), '/ja/products': m(7, 8, 1, 1), '/products': m(99, 99) };

describe('summarizePages (AC-3)', () => {
  it('sums only Korean pages and sorts by 30-day views, then cumulative', () => {
    const s = summarizePages(KO, 'ko');
    expect(s.total).toEqual({ pv30: 50, pvAll: 600, ai30: 3, aiAll: 6 });
    expect(s.pageCount).toBe(3);
    expect(s.pages.map((r) => r.path)).toEqual(['/', '/blog/a', '/products']);
  });
  it('keeps only /ja paths for ja and caps the list', () => {
    const s = summarizePages(JA, 'ja', 1);
    expect(s.total.pv30).toBe(12);
    expect(s.pageCount).toBe(2);
    expect(s.pages).toEqual([{ path: '/ja/products', ...m(7, 8, 1, 1) }]);
    expect(isSummaryPath('ko', '/japan')).toBe(true);
    expect(isSummaryPath('ko', '/administrator')).toBe(true);
    expect(isSummaryPath('ja', '/japan')).toBe(false);
    expect(isSummaryPath('ko', '//evil.example')).toBe(false);
    expect(isSummaryPath('ja', '//ja/x')).toBe(false);
    expect(SUMMARY_TOP).toBe(100);
  });
});

const call = (q: string) => GET(new NextRequest(`https://zoellife.com/api/admin/page-summary${q}`));

describe('GET /api/admin/page-summary (AC-2)', () => {
  beforeEach(() => {
    h.cookie = undefined;
    h.ja = JA;
    h.ko = KO;
  });
  it('refuses without an admin session', async () => {
    const res = await call('?locale=ko');
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain('pv30');
  });
  it('gives an admin the locale total and list, never another locale or admin paths', async () => {
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    const res = await call('?locale=ko');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const body = await res.text();
    expect(JSON.parse(body).summary.total.pv30).toBe(50);
    expect(body).not.toContain('/admin');
    expect(body).not.toContain('/ja/');
    const ja = await (await call('?locale=ja')).json();
    expect(ja.summary.locale).toBe('ja');
    expect(ja.summary.total.pv30).toBe(12);
  });
  it('rejects an unknown locale and returns null when GA4 is unavailable', async () => {
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    expect((await call('?locale=en')).status).toBe(400);
    h.ko = null;
    expect(await (await call('?locale=ko')).json()).toEqual({ success: true, summary: null });
  });
});

describe('panel loading (AC-4)', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    resetSummaryCache();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('picks the locale from the path', () => {
    expect(summaryLocale('/ja')).toBe('ja');
    expect(summaryLocale('/ja/products')).toBe('ja');
    expect(summaryLocale('/japan')).toBe('ko');
    expect(summaryLocale('/products')).toBe('ko');
  });

  it('does not ask again within the deny window after a 401', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await loadSummary('ja')).toBeNull();
    expect(await loadSummary('ja')).toBeNull();
    expect(await loadSummary('ko')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    mem.set('zl:page-summary:denied', String(Date.now() - DENY_TTL_MS - 1));
    await loadSummary('ja');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fetches once per locale for an admin and retries after a failure', async () => {
    const summary = summarizePages(KO, 'ko');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('oops', { status: 500 }))
      .mockResolvedValue(new Response(JSON.stringify({ success: true, summary })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await loadSummary('ko')).toBeNull();
    expect((await loadSummary('ko'))?.total.pv30).toBe(50);
    expect((await loadSummary('ko'))?.total.pv30).toBe(50);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/admin/page-summary?locale=ko', { cache: 'no-store' });
  });
});

describe('language tabs (SPEC-20261216-page-summary AC-6)', () => {
  it('offers both sites, Korean first', () => {
    expect(SUMMARY_TABS).toEqual([
      { locale: 'ko', label: '한국어' },
      { locale: 'ja', label: '일본어' },
    ]);
  });
  it('loads the chosen tab and starts on the page language', () => {
    const s = readFileSync(new URL('../../components/layout/AdminPageSummary.tsx', import.meta.url), 'utf8');
    expect(s).toContain('useState<SummaryLocale | null>(locale)');
    expect(s).toContain('loadSummary(view)');
    expect(s).toContain('onClick={() => setView(tab.locale)}');
  });
});
