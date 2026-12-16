import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { languagePair, withHreflang } from '@/lib/ja/alternates';
import { withJapaneseAlternates } from '@/lib/ja/sitemap';
import { INDEXNOW_ENDPOINT, INDEXNOW_SHARED_ENDPOINT, notifyIndexNow } from '@/lib/seo/indexnow';

/** SPEC-20261216-ja-discovery: per-page ko↔ja hreflang and IndexNow to Bing via the shared endpoint. */

const SITE = 'https://zoellife.com';

describe('per-page hreflang (AC-1)', () => {
  it.each([
    ['/', { ko: '/', ja: '/ja' }],
    ['/ja', { ko: '/', ja: '/ja' }],
    ['/products', { ko: '/products', ja: '/ja/products' }],
    ['/ja/blog/agarwood-in-joseon-annals', { ko: '/blog/agarwood-in-joseon-annals', ja: '/ja/blog/agarwood-in-joseon-annals' }],
    ['/products/daeracheon-cham-agarwood-oil-capsule', { ko: '/products/daeracheon-cham-agarwood-oil-capsule', ja: '/ja/products/daeracheon-cham-agarwood-oil-capsule' }],
  ])('pairs %s', (path, pair) => {
    expect(languagePair(path)).toEqual(pair);
  });

  it.each(['/blog/no-such-ja-post', '/ja/blog/no-such-ja-post', '/partner', '/ja/unknown-ja-only'])(
    'leaves %s without a pair',
    (path) => {
      expect(languagePair(path)).toBeNull();
    },
  );

  it('keeps the canonical and adds reciprocal links with Korean as x-default', () => {
    const ko = withHreflang(`${SITE}/products`);
    const ja = withHreflang(`${SITE}/ja/products`);
    const languages = { 'ko-KR': `${SITE}/products`, 'ja-JP': `${SITE}/ja/products`, 'x-default': `${SITE}/products` };
    expect(ko).toEqual({ canonical: `${SITE}/products`, languages });
    expect(ja).toEqual({ canonical: `${SITE}/ja/products`, languages });
    expect(withHreflang('/')).toEqual({
      canonical: '/',
      languages: { 'ko-KR': SITE, 'ja-JP': `${SITE}/ja`, 'x-default': SITE },
    });
    expect(withHreflang(`${SITE}/blog/no-such-ja-post`)).toEqual({ canonical: `${SITE}/blog/no-such-ja-post` });
    expect(withHreflang('https://example.com/products')).toEqual({ canonical: 'https://example.com/products' });
  });

  it('pairs pages exactly like the sitemap', () => {
    const urls = ['/', '/products', '/blog/agarwood-in-joseon-annals', '/blog/no-such-ja-post', '/partner'];
    const entries = withJapaneseAlternates(
      urls.map((p) => ({ url: p === '/' ? SITE : `${SITE}${p}` })),
      SITE,
    );
    for (const e of entries) {
      const fromPage = withHreflang(e.url).languages ?? null;
      expect(fromPage).toEqual(e.alternates?.languages ?? null);
    }
  });

  it('every public page with a canonical goes through withHreflang', () => {
    const root = fileURLToPath(new URL('../../app', import.meta.url));
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) {
          if (!['admin', 'api'].includes(name)) walk(p);
        } else if (name === 'page.tsx' || name === 'page-helpers.ts') files.push(p);
      }
    };
    walk(root);
    const offenders = files.filter((f) => /alternates: \{ canonical/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
    expect(files.filter((f) => readFileSync(f, 'utf8').includes('alternates: withHreflang(')).length).toBeGreaterThanOrEqual(47);
  });
});

describe('IndexNow to Bing (AC-2)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('still notifies the shared endpoint when Naver fails', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === INDEXNOW_ENDPOINT) throw new Error('naver down');
      return new Response(null, { status: 202 });
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.stubEnv('VERCEL_ENV', 'production');
    await notifyIndexNow(['/ja/products']);
    expect(fetchMock.mock.calls.map(([u]) => u)).toEqual([INDEXNOW_ENDPOINT, INDEXNOW_SHARED_ENDPOINT]);
    const body = JSON.parse(String((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body));
    expect(body.urlList).toEqual([`${SITE}/ja/products`]);
  });
});
