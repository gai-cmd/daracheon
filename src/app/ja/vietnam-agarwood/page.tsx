import type { Metadata } from 'next';
import { readJaList } from '@/lib/ja/data';
import type { Product } from '@/data/products';
import JaTopicHub from '../_topics/JaTopicHub';
import { VIETNAM_AGARWOOD } from '../_topics/content/vietnam-agarwood';
import { readJaFurtherReading, VIETNAM_FURTHER_READING_SLUGS } from '../_topics/further-reading';
import { jaTopicMetadata, JA_BRAND_SUFFIX, toTopicProduct } from '../_topics/page-helpers';

export const dynamic = 'force-dynamic';

const TITLE = 'ベトナム沈香 — 歴史に残る産地・学名・直営農場';

export const metadata: Metadata = jaTopicMetadata({
  path: VIETNAM_AGARWOOD.path,
  title: `${TITLE}${JA_BRAND_SUFFIX}`,
  ogTitle: `${TITLE}${JA_BRAND_SUFFIX}`,
  description:
    '古文献が記した沈香の主産地ベトナム。沈香樹の学名アガロチャ、ハティン・ドンナイなど5か所の直営農場、購入時に確認したい証明書類。',
  keywords: ['ベトナム沈香', 'ベトナム産沈香', 'ベトナム 沈香 農場', 'ハティン 沈香', 'ベトナム沈香 見分け方', 'アガロチャ沈香', 'Aquilaria agallocha Roxburgh', 'ベトナム沈香 価格'],
  image: VIETNAM_AGARWOOD.heroImage?.src,
});

export default async function JaVietnamAgarwoodPage() {
  const [products, furtherReading] = await Promise.all([
    readJaList<Product>('products'),
    readJaFurtherReading(VIETNAM_FURTHER_READING_SLUGS),
  ]);
  const featured = products
    .filter((p) => p.published !== false && p.slug)
    .slice(0, 4)
    .map((p) => toTopicProduct(p));
  return <JaTopicHub content={VIETNAM_AGARWOOD} products={featured} furtherReading={furtherReading} />;
}
