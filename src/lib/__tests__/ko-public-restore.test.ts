import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/** SPEC-20261216-ko-public-restore: Korean pages are public; Korean metrics stay admin-only. */

const h = vi.hoisted(() => ({ cookie: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined) }),
}));
vi.mock('@/lib/ja/page-metrics', async (orig) => ({
  ...(await orig<typeof import('@/lib/ja/page-metrics')>()),
  getKoPageMetrics: async () => ({ '/products': { pv30: 1, ai30: 0, pvAll: 2, aiAll: 0 } }),
}));

import { middleware } from '@/middleware';
import { createSessionToken } from '@/lib/auth';
import { getKoPageMetricsForAdmin } from '@/lib/ja/admin-metrics';
import {
  clearDenied,
  deniedRecently,
  isAdminScreen,
  markDenied,
} from '@/components/layout/AdminPageSummary';

const req = (path: string) => new NextRequest(`https://zoellife.com${path}`);

beforeEach(() => {
  h.cookie = undefined;
});

describe('Korean pages are public again (AC-1)', () => {
  it.each(['/', '/products', '/products/some-slug', '/blog/x', '/brand-story?utm_source=qr'])(
    '%s passes through without a session',
    async (path) => {
      const res = await middleware(req(path));
      expect(res.headers.get('location')).toBeNull();
      expect(res.headers.get('x-middleware-next')).toBe('1');
    },
  );
  it('still refuses the admin API without a session', async () => {
    const res = await middleware(req('/api/admin/page-stat?path=/'));
    expect(res.status).toBe(401);
  });
});

describe('Korean list metrics stay admin-only (AC-2)', () => {
  it('gives visitors no metrics', async () => {
    expect(await getKoPageMetricsForAdmin()).toBeNull();
  });
  it('gives a forged cookie no metrics', async () => {
    h.cookie = 'forged.token';
    expect(await getKoPageMetricsForAdmin()).toBeNull();
  });
  it('gives an admin the Korean metrics', async () => {
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    expect(await getKoPageMetricsForAdmin()).toEqual({ '/products': { pv30: 1, ai30: 0, pvAll: 2, aiAll: 0 } });
  });
});

describe('public Korean list pages read metrics only through the admin wrapper (AC-2)', () => {
  it.each(['../../app/products/page.tsx', '../../app/blog/page.tsx'])('%s', (file) => {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8');
    expect(src).toContain('getKoPageMetricsForAdmin()');
    expect(src).not.toMatch(/\bgetKoPageMetrics\(/);
  });
});

describe('the 401 wait is shared and lifted on /admin (AC-4, AC-5)', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('starts and clears the wait', () => {
    expect(deniedRecently()).toBe(false);
    markDenied();
    expect(deniedRecently()).toBe(true);
    clearDenied();
    expect(deniedRecently()).toBe(false);
  });
  it('treats signed-in admin screens only as the place to clear it', () => {
    expect(isAdminScreen('/admin')).toBe(true);
    expect(isAdminScreen('/admin/products')).toBe(true);
    expect(isAdminScreen('/admin/login')).toBe(false);
    expect(isAdminScreen('/admin/password-reset')).toBe(false);
    expect(isAdminScreen('/admin/sso-handoff')).toBe(false);
    expect(isAdminScreen('/administrator')).toBe(false);
    expect(isAdminScreen('/products')).toBe(false);
  });
});
