// 일본어판(/ja) AEO 공용 데이터 — /ja/sitemap.xml · /ja/llms.txt · /ja/llms-full.txt 가 함께 쓴다.
// 모두 빌드에 포함된 일본어 정적 데이터(src/content/ja, src/app/ja/_topics, 홈 FAQ)만 읽으므로
// DB 를 읽지 않고 빌드 때 한 번 만들어진다(정적). 새 사실·평가어를 지어내지 않는다 —
// 화면에 이미 나오는 일본어 문구만 모은다.
import type { MetadataRoute } from 'next';
import type { Product } from '@/data/products';
import type { BlogPost } from '@/types/blog';
import { canonicalProductSlug } from '@/lib/product-slugs';
import jaProducts from '@/content/ja/products.json';
import jaBlogPosts from '@/content/ja/blogPosts.json';
import jaBlogCategories from '@/content/ja/blogCategories.json';
import jaFaq from '@/content/ja/faq.json';
import { HOME_FAQ_JA } from '@/app/ja/_home/home-faq-ja';
import { AGARWOOD_BENEFITS } from '@/app/ja/_topics/content/agarwood-benefits';
import { AGARWOOD_HWAN } from '@/app/ja/_topics/content/agarwood-hwan';
import { AGARWOOD_OIL } from '@/app/ja/_topics/content/agarwood-oil';
import { AGARWOOD_TEA } from '@/app/ja/_topics/content/agarwood-tea';
import { VIETNAM_AGARWOOD } from '@/app/ja/_topics/content/vietnam-agarwood';
import { jaBlogTitle } from '@/app/ja/blog/_lib/blog-ja';
import { jaPriceText } from '@/app/ja/products/_lib/ja-commerce';
import { llmsProductPrice } from '@/app/llms.txt/llms-facts';

export const JA_SITE = 'https://zoellife.com';
export const JA_BRAND_NAME = '大羅天 ZOEL LIFE';

export const JA_TOPIC_HUBS = [VIETNAM_AGARWOOD, AGARWOOD_OIL, AGARWOOD_BENEFITS, AGARWOOD_HWAN, AGARWOOD_TEA];
export { HOME_FAQ_JA };

/** 화면에 공개된 일본어 제품(공개 여부는 한국어판과 같은 published 기준). */
export function jaVisibleProducts(): Product[] {
  return (jaProducts as unknown as Product[]).filter((p) => p.slug && p.published !== false);
}

export function jaProductPath(p: Pick<Product, 'slug'>): string {
  return `/ja/products/${canonicalProductSlug(p.slug)}`;
}

/** 가격·재고 — 한국어판 llms.txt 와 같은 가격 계산을 원화 그대로 「ウォン」 표기로. */
export function jaProductPriceAndStock(p: Product): string {
  const price = jaPriceText(llmsProductPrice(p) ?? '');
  return `${price} · ${p.inStock ? '販売中' : '品切れ'}`;
}

export function jaPublishedPosts(): BlogPost[] {
  return (jaBlogPosts as unknown as BlogPost[])
    .filter((p) => p.status === 'published' && p.slug)
    .sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt));
}

export function jaPostTitle(p: BlogPost): string {
  return jaBlogTitle(p);
}

export function jaBlogCategoryList(): Array<{ id: string; name: string; description?: string }> {
  return jaBlogCategories as Array<{ id: string; name: string; description?: string }>;
}

/** /ja/company の「よくあるご質問」と同じデータ。 */
export function jaCompanyFaq(): Array<{ q: string; a: string }> {
  return (jaFaq as Array<{ question?: string; answer?: string }>)
    .filter((f) => f.question && f.answer)
    .map((f) => ({ q: f.question as string, a: f.answer as string }));
}

/** 일본어판 페이지(정적 경로) — 한국어판 sitemap 의 정적 경로 중 일본어판이 있는 것. */
export const JA_STATIC_PAGES: Array<{ path: string; label: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
  { path: '/ja', label: 'ホーム', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/ja/about-agarwood', label: '沈香について', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/vietnam-agarwood', label: 'ベトナム沈香（産地の文献・学名・5か所の直営農場）', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/agarwood-oil', label: '沈香オイル（製法・選び方・使い方）', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/agarwood-benefits', label: '沈香の効能', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/agarwood-hwan', label: '沈香丸・沈香丹', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/agarwood-tea', label: '沈香茶', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/ja/brand-story', label: 'ブランドの物語', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/ja/showroom', label: 'ショールーム', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/ja/products', label: '製品紹介', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/ja/home-shopping', label: 'テレビショッピング', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ja/naver-live', label: 'ライブ配信', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ja/company', label: '会社概要・お問い合わせ・よくあるご質問', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/ja/media', label: '農場の物語（生産・検証工程、写真・動画）', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ja/reviews', label: 'お客様の声', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/ja/blog', label: 'ブログ', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/ja/videos', label: '動画', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/ja/guide', label: '製品詳細', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/ja/privacy', label: 'プライバシーポリシー', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/ja/terms', label: '利用規約', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/ja/image-license', label: '画像のご利用について', changeFrequency: 'yearly', priority: 0.3 },
];
