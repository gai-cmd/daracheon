import type { MetadataRoute } from 'next';
import {
  JA_SITE,
  JA_STATIC_PAGES,
  JA_TOPIC_HUBS,
  jaBlogCategoryList,
  jaProductPath,
  jaPublishedPosts,
  jaVisibleProducts,
} from '@/lib/ja/aeo';

// 일본어판 전용 sitemap(/ja/sitemap.xml) — robots.txt 에 한국어 sitemap 과 함께 등록한다.
// 일본어 정적 데이터만 읽어 빌드 때 한 번 만든다(DB 미사용). 각 URL 에 ko-KR ↔ ja-JP hreflang 을 건다.
export const dynamic = 'force-static';

function alternates(jaPath: string) {
  const ko = `${JA_SITE}${jaPath.replace(/^\/ja/, '') || ''}`;
  return { languages: { 'ko-KR': ko, 'ja-JP': `${JA_SITE}${jaPath}`, 'x-default': ko } };
}

function validDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const hubDates = new Map(JA_TOPIC_HUBS.map((h) => [`/ja${h.path}`, validDate(h.dateModified)]));
  const posts = jaPublishedPosts();
  const latestPost = posts.map((p) => validDate(p.updatedAt)).find(Boolean);

  const staticEntries: MetadataRoute.Sitemap = JA_STATIC_PAGES.map((p) => {
    const lastModified = hubDates.get(p.path) ?? (p.path === '/ja/blog' ? latestPost : undefined);
    return {
      url: `${JA_SITE}${p.path}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
      alternates: alternates(p.path),
    };
  });

  const productEntries: MetadataRoute.Sitemap = jaVisibleProducts().map((p) => {
    const path = jaProductPath(p);
    return { url: `${JA_SITE}${path}`, changeFrequency: 'weekly', priority: 0.8, alternates: alternates(path) };
  });

  const postEntries: MetadataRoute.Sitemap = posts.map((p) => {
    const path = `/ja/blog/${p.slug}`;
    const lastModified = validDate(p.updatedAt);
    return {
      url: `${JA_SITE}${path}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: 'monthly',
      priority: 0.7,
      ...(p.coverImage?.startsWith('http') ? { images: [p.coverImage] } : {}),
      alternates: alternates(path),
    };
  });

  const usedCategories = new Set(posts.map((p) => p.categoryId));
  const categoryEntries: MetadataRoute.Sitemap = jaBlogCategoryList()
    .filter((c) => usedCategories.has(c.id))
    .map((c) => {
      const path = `/ja/blog/category/${c.id}`;
      return { url: `${JA_SITE}${path}`, changeFrequency: 'weekly', priority: 0.6, alternates: alternates(path) };
    });

  return [...staticEntries, ...productEntries, ...postEntries, ...categoryEntries];
}
