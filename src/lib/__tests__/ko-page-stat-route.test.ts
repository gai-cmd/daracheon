import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/** SPEC-20261216-ko-view-bar AC-6: the admin-only page-stat API returns one path, never the map. */

const h = vi.hoisted(() => ({ cookie: undefined as string | undefined, metrics: null as unknown }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined) }),
}));
vi.mock('@/lib/ja/page-metrics', async (orig) => ({
  ...(await orig<typeof import('@/lib/ja/page-metrics')>()),
  getKoPageMetrics: async () => h.metrics,
}));

import { GET } from '@/app/api/admin/page-stat/route';
import { createSessionToken } from '@/lib/auth';

const call = (q: string) => GET(new NextRequest(`https://zoellife.com/api/admin/page-stat${q}`));

beforeEach(() => {
  h.cookie = undefined;
  h.metrics = {
    '/products': { pv30: 9, ai30: 1, pvAll: 20, aiAll: 2 },
    '/auth/SECRET': { pv30: 1, ai30: 0, pvAll: 1, aiAll: 0 },
  };
});

describe('GET /api/admin/page-stat', () => {
  it('refuses without an admin session', async () => {
    const res = await call('?path=/products');
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain('pv30');
  });
  it('returns only the asked path for an admin', async () => {
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    const res = await call('?path=' + encodeURIComponent('/products/'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const body = await res.text();
    expect(JSON.parse(body)).toEqual({ success: true, metric: { pv30: 9, ai30: 1, pvAll: 20, aiAll: 2 } });
    expect(body).not.toContain('SECRET');
  });
  it('rejects a non-path and returns null when GA4 is unavailable', async () => {
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    expect((await call('?path=https://x')).status).toBe(400);
    h.metrics = null;
    expect(await (await call('?path=/products')).json()).toEqual({ success: true, metric: null });
  });
});
