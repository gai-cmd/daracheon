import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { SESSION_COOKIE, createSessionToken } from '@/lib/auth';

// SPEC-20261215-ko-admin-gate — end-to-end through the real middleware.
const req = (path: string, cookie?: string, method = 'GET') =>
  new NextRequest(new URL(path, 'https://zoellife.com'), {
    method,
    headers: { host: 'zoellife.com', ...(cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {}) },
  });

describe('Korean admin gate in middleware', () => {
  it('redirects a visitor without a session to the matching /ja page', async () => {
    const res = await middleware(req('/products'));
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://zoellife.com/ja/products');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect((await middleware(req('/'))).headers.get('location')).toBe('https://zoellife.com/ja');
    expect((await middleware(req('/products/x?utm_source=qr', undefined, 'HEAD'))).headers.get('location')).toBe(
      'https://zoellife.com/ja/products?utm_source=qr',
    );
  });

  it('lets the Japanese site, QR links and non-GET requests through', async () => {
    for (const p of ['/ja/products', '/q/abc', '/scan/abc', '/robots.txt']) {
      expect((await middleware(req(p))).headers.get('location'), p).toBeNull();
    }
    expect((await middleware(req('/products', undefined, 'POST'))).headers.get('location')).toBeNull();
  });

  it('lets a signed-in admin see Korean pages', async () => {
    const token = await createSessionToken({ email: 'admin@example.com', role: 'admin' } as never);
    const res = await middleware(req('/products', token));
    expect(res.headers.get('location')).toBeNull();
  });

  it('rejects a forged session cookie', async () => {
    const res = await middleware(req('/products', 'forged.value'));
    expect(res.status).toBe(302);
  });
});
