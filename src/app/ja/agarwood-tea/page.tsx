import type { Metadata } from 'next';
import { readJaList } from '@/lib/ja/data';
import type { Product } from '@/data/products';
import { canonicalProductSlug } from '@/lib/product-slugs';
import JaTopicHub from '../_topics/JaTopicHub';
import { AGARWOOD_TEA } from '../_topics/content/agarwood-tea';
import { inCategory, jaTopicMetadata, JA_BRAND_SUFFIX, toTopicProduct } from '../_topics/page-helpers';

export const dynamic = 'force-dynamic';

const OG_TITLE = '沈香茶の淹れ方・選び方';
const EXTRA_SLUGS = ['agarwood-stick-100g'];

export const metadata: Metadata = jaTopicMetadata({
  path: AGARWOOD_TEA.path,
  title: `${OG_TITLE}${JA_BRAND_SUFFIX}`,
  ogTitle: OG_TITLE,
  description:
    '「沈香パラミニャ茶」「沈香茶・沈香水セット」「沈香スティック」のお湯の量と3煎目までのお湯での淹れ方、内容量・構成・消費期限の比較、保管方法と注意事項。',
  keywords: ['沈香茶', '沈香 お茶', '沈香茶 淹れ方', '沈香茶 飲み方', '沈香パラミニャ茶', '沈香茶 セット', '沈香スティック', '沈香茶 選び方'],
  image: AGARWOOD_TEA.heroImage?.src,
});

export default async function JaAgarwoodTeaPage() {
  const products = await readJaList<Product>('products');
  const teas = products
    .filter(
      (p) =>
        p.published !== false &&
        p.slug &&
        (inCategory(p, ['차', '茶', 'Tea']) || EXTRA_SLUGS.includes(canonicalProductSlug(p.slug))),
    )
    .map((p) => toTopicProduct(p, true));
  return <JaTopicHub content={AGARWOOD_TEA} products={teas} />;
}
