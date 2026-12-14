import type { Metadata } from 'next';
import { readJaList } from '@/lib/ja/data';
import type { Product } from '@/data/products';
import JaTopicHub from '../_topics/JaTopicHub';
import { AGARWOOD_OIL } from '../_topics/content/agarwood-oil';
import { OIL_FURTHER_READING_LABELS_JA, OIL_FURTHER_READING_SLUGS, readJaFurtherReading } from '../_topics/further-reading';
import { inCategory, jaTopicMetadata, JA_BRAND_SUFFIX, toTopicProduct } from '../_topics/page-helpers';

export const dynamic = 'force-dynamic';

const TITLE = '沈香オイルとは？つくり方・選び方・使い方';

export const metadata: Metadata = jaTopicMetadata({
  path: AGARWOOD_OIL.path,
  title: `${TITLE}${JA_BRAND_SUFFIX}`,
  ogTitle: `${TITLE}${JA_BRAND_SUFFIX}`,
  description: '沈香オイルの定義、72時間蒸留の12工程、良い沈香オイルを選ぶ基準、エッセンシャルオイルとカプセルの違い。',
  keywords: ['沈香オイル', '沈香 オイル', '沈香エッセンシャルオイル', '沈香オイルカプセル', '沈香オイル 効能', '沈香オイル 選び方', '沈香オイル 使い方', 'アガロチャ沈香オイル'],
  image: AGARWOOD_OIL.heroImage?.src,
});

export default async function JaAgarwoodOilPage() {
  const [products, furtherReading] = await Promise.all([
    readJaList<Product>('products'),
    readJaFurtherReading(OIL_FURTHER_READING_SLUGS, OIL_FURTHER_READING_LABELS_JA),
  ]);
  const oils = products
    .filter((p) => p.published !== false && p.slug && inCategory(p, ['오일', 'オイル', 'Essential Oil']))
    .map((p) => toTopicProduct(p));
  return <JaTopicHub content={AGARWOOD_OIL} products={oils} furtherReading={furtherReading} />;
}
