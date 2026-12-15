import { describe, expect, it } from 'vitest';
import { koGateTarget } from '@/lib/ko-gate';

// SPEC-20261215-ko-admin-gate
describe('koGateTarget', () => {
  it('sends Korean pages to the matching /ja section, else /ja', () => {
    expect(koGateTarget('/')).toBe('/ja');
    expect(koGateTarget('/products')).toBe('/ja/products');
    expect(koGateTarget('/products/some-slug')).toBe('/ja/products');
    expect(koGateTarget('/blog/a-post')).toBe('/ja/blog');
    expect(koGateTarget('/Brand-Story')).toBe('/ja/brand-story');
    expect(koGateTarget('/process')).toBe('/ja');
    expect(koGateTarget('/products-v2/')).toBe('/ja');
  });

  it('leaves the Japanese site, admin, APIs, QR/authenticity links, portals and files open', () => {
    for (const p of [
      '/ja',
      '/ja/products',
      '/japan-not-ja-but-prefix-check',
      '/admin',
      '/admin/login',
      '/api/inquiries',
      '/api/cron/ga4-daily-report',
      '/partner/login',
      '/console',
      '/thesis',
      '/q/abc',
      '/scan/abc',
      '/auth/abc',
      '/review/abc',
      '/edition/tok',
      '/robots.txt',
      '/sitemap.xml',
      '/rss.xml',
      '/llms.txt',
      '/icon.png',
      '/opengraph-image.jpg',
      '/_next/data/x.json',
    ]) {
      const t = koGateTarget(p);
      if (p === '/japan-not-ja-but-prefix-check') expect(t).toBe('/ja');
      else expect(t, p).toBeNull();
    }
  });
});
