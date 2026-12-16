// 일본어 허브 페이지 공용 — 제품 매핑과 메타데이터(og:locale ja_JP, /ja canonical).
import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import type { Product } from '@/data/products';
import type { TopicProduct } from '@/components/seo/TopicHub';
import { SITE_URL } from '@/lib/seo/image';
import { pageOpenGraph } from '@/lib/seo/og';
import { canonicalProductSlug } from '@/lib/product-slugs';

export const JA_BRAND_SUFFIX = ' | 大羅天「眞」沈香';

/** 분류 값이 번역돼도 맞도록 categoryEn·한국어·일본어 분류를 모두 본다. */
export function inCategory(p: Product, names: readonly string[]): boolean {
  return names.includes(p.category ?? '') || names.includes(p.categoryEn ?? '');
}

export function toTopicProduct(p: Product, canonical = false): TopicProduct {
  return {
    slug: canonical ? canonicalProductSlug(p.slug) : p.slug,
    name: p.name,
    image: p.image,
    shortDescription: p.shortDescription,
    category: p.categoryEn ?? p.category,
  };
}

export function jaTopicMetadata(input: {
  path: string;
  title: string;
  ogTitle: string;
  description: string;
  keywords: string[];
  image?: string;
}): Metadata {
  const path = `/ja${input.path}`;
  return {
    title: { absolute: input.title },
    description: input.description,
    keywords: input.keywords,
    alternates: withHreflang(`${SITE_URL}${path}`),
    openGraph: {
      ...pageOpenGraph({ path, title: input.ogTitle, description: input.description, image: input.image }),
      siteName: '大羅天 ZOEL LIFE',
      locale: 'ja_JP',
    },
  };
}
