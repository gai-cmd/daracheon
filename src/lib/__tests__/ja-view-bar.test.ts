import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ViewBar from '@/app/ja/_components/ViewBar';
import BlogCard from '@/app/ja/blog/_components/BlogCard';
import { JA_METRICS_SINCE } from '@/lib/ja/page-metrics';
import type { BlogPostListItem } from '@/lib/blog/store';

// SPEC-20261215-ja-view-bar AC-7
describe('ViewBar', () => {
  const out = renderToStaticMarkup(
    createElement(ViewBar, { ratio: 0.5, pv30: 5, ai30: 2, pvAll: 8, aiAll: 3 }),
  );

  it('renders the bar width, the number line and the cumulative title with fixed hex colours', () => {
    expect(out).toContain('data-view-bar');
    expect(out).toContain('width:50%');
    expect(out).toContain('#c9a84c');
    expect(out).toContain('30日 5 PV · 累計 8 · AI流入 2');
    expect(out).toContain(`title="累計 8 PV · AI流入 3（${JA_METRICS_SINCE}〜）"`);
  });

  it('does not use the remapped --lx-* tokens', () => {
    expect(out).not.toContain('var(--lx');
  });

  it('formats numbers with en-US grouping', () => {
    const big = renderToStaticMarkup(
      createElement(ViewBar, { ratio: 1, pv30: 1234, ai30: 12, pvAll: 2345, aiAll: 30 }),
    );
    expect(big).toContain('30日 1,234 PV · 累計 2,345 · AI流入 12');
    expect(big).toContain('width:100%');
  });
});

describe('BlogCard without metrics', () => {
  it('renders no view bar', () => {
    const post = {
      id: 'p1',
      slug: 'x',
      title: 'タイトル',
      categoryId: 'c1',
      tags: [],
      status: 'published',
      createdAt: '2026-12-14T00:00:00.000Z',
    } as unknown as BlogPostListItem;
    const html = renderToStaticMarkup(createElement(BlogCard, { post }));
    expect(html).toContain('/ja/blog/x');
    expect(html.match(/data-view-bar/g) ?? []).toHaveLength(0);
  });
});
