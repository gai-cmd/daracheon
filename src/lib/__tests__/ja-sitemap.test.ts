import { describe, expect, it } from 'vitest';
import { withJapaneseAlternates } from '@/lib/ja/sitemap';
import { jaHref } from '@/lib/ja/href';
import jaBlogPosts from '@/content/ja/blogPosts.json';

const BASE = 'https://zoellife.com';

describe('jaHref', () => {
  it('maps translated routes under /ja and leaves others alone', () => {
    expect(jaHref('/')).toBe('/ja');
    expect(jaHref('/products/oil?x=1')).toBe('/ja/products/oil?x=1');
    expect(jaHref('/#faq')).toBe('/ja#faq');
    expect(jaHref('/api/contact')).toBe('/api/contact');
    expect(jaHref('/scan/abc')).toBe('/scan/abc');
    expect(jaHref('https://example.com/x')).toBe('https://example.com/x');
    expect(jaHref('/ja/blog')).toBe('/ja/blog');
  });
});

describe('withJapaneseAlternates', () => {
  it('pairs ko/ja for translated pages and adds /ja entries', () => {
    const slug = (jaBlogPosts as Array<{ slug: string }>)[0].slug;
    const out = withJapaneseAlternates(
      [
        { url: BASE, priority: 1 },
        { url: `${BASE}/blog/${slug}` },
        { url: `${BASE}/blog/not-translated-yet` },
      ],
      BASE,
    );
    const home = out.find((e) => e.url === BASE);
    expect(home?.alternates?.languages).toEqual({ 'ko-KR': BASE, 'ja-JP': `${BASE}/ja`, 'x-default': BASE });
    expect(out.some((e) => e.url === `${BASE}/ja`)).toBe(true);
    expect(out.some((e) => e.url === `${BASE}/ja/blog/${slug}`)).toBe(true);
    // 일본어판이 없는 글은 /ja 항목을 만들지 않는다.
    expect(out.some((e) => e.url === `${BASE}/ja/blog/not-translated-yet`)).toBe(false);
    expect(out.find((e) => e.url === `${BASE}/blog/not-translated-yet`)?.alternates).toBeUndefined();
  });
});
