import { readJaList } from '@/lib/ja/data';
import { blogOgTitle } from '@/lib/blog/post-seo';
import { jaBlogTitle } from '@/app/ja/blog/_lib/blog-ja';
import { absolutize, absolutizeHtmlUrls, cdata, imageMimeType } from '@/lib/blog/rss';
import { stripEmptyFigcaptions } from '@/lib/blog/sanitize';
import { rewriteSmartstoreLinks } from '@/data/store';
import { JA_RSS_PATH, JA_RSS_TITLE } from '@/lib/ja/site-jsonld';
import type { BlogPost } from '@/types/blog';

// 일본어판 RSS 2.0 피드 — /ja/blog 의 공개 글(정적 JSON, src/content/ja/blogPosts.json).
// 데이터가 빌드에 포함된 정적 파일이라 빌드 때 한 번만 만들고(force-static) DB 를 읽지 않는다.
const SITE_URL = 'https://zoellife.com';
const MAX_ITEMS = 50;

export const dynamic = 'force-static';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rfc822(iso: string | undefined, fallback: Date): string {
  const d = iso ? new Date(iso) : fallback;
  return (Number.isNaN(d.getTime()) ? fallback : d).toUTCString();
}

export async function GET() {
  const now = new Date();
  const [posts, categories] = await Promise.all([
    readJaList<BlogPost>('blogPosts'),
    readJaList<{ id: string; name: string }>('blogCategories'),
  ]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const published = posts
    .filter((p) => p.status === 'published' && p.slug)
    .sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt))
    .slice(0, MAX_ITEMS);

  let lastBuild = now;
  if (published[0]) {
    const d = new Date(published[0].updatedAt);
    if (!Number.isNaN(d.getTime())) lastBuild = d;
  }

  const items = published
    .map((p) => {
      const url = `${SITE_URL}/ja/blog/${p.slug}`;
      const cat = categoryName.get(p.categoryId);
      const title = blogOgTitle(jaBlogTitle(p));
      const body = p.content
        ? absolutizeHtmlUrls(rewriteSmartstoreLinks(stripEmptyFigcaptions(p.content)), SITE_URL)
        : '';
      const cover = p.coverImage ? absolutize(p.coverImage, SITE_URL) : '';
      const coverType = cover ? imageMimeType(cover) : null;
      return [
        '    <item>',
        `      <title>${esc(title)}</title>`,
        `      <link>${esc(url)}</link>`,
        `      <guid isPermaLink="true">${esc(url)}</guid>`,
        `      <pubDate>${rfc822(p.publishedAt ?? p.createdAt, now)}</pubDate>`,
        p.author ? `      <dc:creator>${esc(p.author)}</dc:creator>` : '',
        cat ? `      <category>${esc(cat)}</category>` : '',
        `      <description>${esc(p.excerpt || p.title)}</description>`,
        body ? `      <content:encoded>${cdata(body)}</content:encoded>` : '',
        coverType ? `      <enclosure url="${esc(cover)}" type="${coverType}" length="0" />` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${esc(JA_RSS_TITLE)}</title>`,
    `    <link>${esc(`${SITE_URL}/ja/blog`)}</link>`,
    '    <description>大羅天「眞」沈香のブログ。沈香の歴史・見分け方・使い方と、ベトナム直営農場のお知らせ。</description>',
    '    <language>ja-JP</language>',
    `    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${esc(`${SITE_URL}${JA_RSS_PATH}`)}" rel="self" type="application/rss+xml" />`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
