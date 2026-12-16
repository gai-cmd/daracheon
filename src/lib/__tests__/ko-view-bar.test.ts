import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { BlogPostListItem } from '@/lib/blog/store';

/** SPEC-20261216-ko-view-bar — Korean bar, Korean page stat and the Korean blog card. */

const nav = vi.hoisted(() => ({ pathname: '/products' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

import ViewBar from '@/app/ja/_components/ViewBar';
import PageStat, { PageStatPill, isKoStatPath } from '@/app/ja/_components/PageStat';
import BlogCard from '@/app/blog/BlogCard';
import { KO_METRICS_SINCE } from '@/lib/ja/page-metrics';

const M = { pv30: 1234, ai30: 5, pvAll: 9000, aiAll: 7 };

describe('ViewBar locale ko (AC-2)', () => {
  it('uses Korean wording and the Korean since date', () => {
    const out = renderToStaticMarkup(createElement(ViewBar, { ratio: 0.5, ...M, locale: 'ko' }));
    expect(out).toContain('30일 1,234 PV · 누적 9,000 · AI 유입 5');
    expect(out).toContain(`title="누적 9,000 PV · AI 유입 7 (${KO_METRICS_SINCE}~)"`);
    expect(out).toContain('width:50%');
  });
});

describe('Korean page stat pill (AC-3)', () => {
  it('uses Korean wording and stays off /ja', () => {
    const out = renderToStaticMarkup(createElement(PageStatPill, { m: M, locale: 'ko' }));
    expect(out).toContain('이 페이지');
    expect(out).toContain('30일 1,234 PV · 누적 9,000 · AI 유입 5');
    expect(out).toContain(`(${KO_METRICS_SINCE}~)`);
    expect(isKoStatPath('/products')).toBe(true);
    expect(isKoStatPath('/japan')).toBe(true);
    expect(isKoStatPath('/ja')).toBe(false);
    expect(isKoStatPath('/ja/products')).toBe(false);
  });
  it('keeps the Japanese pill unchanged', () => {
    nav.pathname = '/ja/products/';
    const out = renderToStaticMarkup(createElement(PageStat, { metrics: { '/ja/products': M } }));
    expect(out).toContain('このページ');
    expect(out).toContain('30日 1,234 PV · 累計 9,000 · AI流入 5');
  });
});

describe('Korean BlogCard (AC-4)', () => {
  const post = { id: '1', slug: 'a', title: 'T', categoryId: 'c', tags: [], createdAt: '2026-01-01' } as unknown as BlogPostListItem;
  it('draws the bar only when metrics are given', () => {
    expect(renderToStaticMarkup(createElement(BlogCard, { post }))).not.toContain('data-view-bar');
    const out = renderToStaticMarkup(createElement(BlogCard, { post, metrics: { ratio: 1, ...M } }));
    expect(out).toContain('data-view-bar');
    expect(out).toContain('AI 유입');
  });
});
