// 일본어판(/ja) sitemap 확장.
// 한국어 URL 중 일본어판이 실제로 있는 것만 골라 ko-KR ↔ ja-JP hreflang 을 서로 걸고, /ja URL 항목을 추가한다.
// 일본어판이 없는 URL(번역 전 새 블로그 글 등)은 기존 ko-KR 단일 신호를 그대로 둔다.
import type { MetadataRoute } from 'next';
import { canonicalProductSlug } from '@/lib/product-slugs';
import jaProducts from '@/content/ja/products.json';
import jaBlogPosts from '@/content/ja/blogPosts.json';
import jaBlogCategories from '@/content/ja/blogCategories.json';
import { JA_PREFIX, jaHref } from './href';

type Entry = MetadataRoute.Sitemap[number];

function availableJaPaths(): Set<string> {
  const paths = new Set<string>();
  for (const p of jaProducts as Array<{ slug?: string; published?: boolean }>) {
    if (p.slug && p.published !== false) paths.add(`/products/${canonicalProductSlug(p.slug)}`);
  }
  for (const p of jaBlogPosts as Array<{ slug?: string; status?: string }>) {
    if (p.slug && p.status === 'published') paths.add(`/blog/${p.slug}`);
  }
  for (const c of jaBlogCategories as Array<{ id?: string }>) {
    if (c.id) paths.add(`/blog/category/${c.id}`);
  }
  return paths;
}

// 동적 세그먼트가 있는 접두사 — 개별 항목이 일본어 데이터에 있을 때만 대응 URL 로 본다.
const DYNAMIC_PREFIXES = ['/products/', '/blog/'];

export function withJapaneseAlternates(entries: MetadataRoute.Sitemap, baseUrl: string): MetadataRoute.Sitemap {
  const dynamicAvailable = availableJaPaths();
  const jaEntries: Entry[] = [];

  const out = entries.map((entry) => {
    if (!entry.url.startsWith(baseUrl)) return entry;
    const path = entry.url.slice(baseUrl.length) || '/';
    const jaPath = jaHref(path);
    if (!jaPath.startsWith(JA_PREFIX)) return entry;
    if (DYNAMIC_PREFIXES.some((p) => path.startsWith(p)) && !dynamicAvailable.has(path)) return entry;

    const jaUrl = `${baseUrl}${jaPath}`;
    const alternates = {
      languages: { 'ko-KR': entry.url, 'ja-JP': jaUrl, 'x-default': entry.url },
    };
    jaEntries.push({
      url: jaUrl,
      ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
      ...(entry.images ? { images: entry.images } : {}),
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates,
    });
    return { ...entry, alternates };
  });

  return [...out, ...jaEntries];
}
