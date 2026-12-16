import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { BlogPostListItem } from '@/lib/blog/store';

/** SPEC-20261216-ko-view-bar — Korean bar, Korean page stat and the Korean blog card. */

const nav = vi.hoisted(() => ({ pathname: '/products' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

import ViewBar from '@/app/ja/_components/ViewBar';
import PageStat, { isKoStatPath } from '@/app/ja/_components/PageStat';
import BlogCard from '@/app/blog/BlogCard';
import { KO_METRICS_SINCE } from '@/lib/ja/page-metrics';

const M = { pv30: 1234, ai30: 5, pvAll: 9000, aiAll: 7 };

describe('ViewBar locale ko (AC-2)', () => {
  it('uses Korean wording and the Korean since date', () => {
    const out = renderToStaticMarkup(createElement(ViewBar, { ratio: 0.5, ...M, locale: 'ko' }));
    expect(out).toContain('30일 1,234 PV · AI 유입 5');
    expect(out).toContain(`title="누적 9,000 PV · AI 유입 7 (${KO_METRICS_SINCE}~)"`);
    expect(out).toContain('width:50%');
  });
});

describe('PageStat locale ko (AC-3)', () => {
  const metrics = { '/products': M };
  it('shows the current Korean page and stays off /ja', () => {
    nav.pathname = '/products/';
    const out = renderToStaticMarkup(createElement(PageStat, { metrics, locale: 'ko' }));
    expect(out).toContain('이 페이지');
    expect(out).toContain('30일 1,234 PV · AI 유입 5');
    expect(out).toContain(`(${KO_METRICS_SINCE}~)`);
    nav.pathname = '/ja/products';
    expect(renderToStaticMarkup(createElement(PageStat, { metrics, locale: 'ko' }))).toBe('');
    expect(isKoStatPath('/japan')).toBe(true);
    expect(isKoStatPath('/ja')).toBe(false);
  });
  it('renders nothing without metrics', () => {
    nav.pathname = '/products';
    expect(renderToStaticMarkup(createElement(PageStat, { metrics: null, locale: 'ko' }))).toBe('');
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
