import type { Metadata } from 'next';
import { readJaList } from '@/lib/ja/data';
import type { Product } from '@/data/products';
import JaTopicHub from '../_topics/JaTopicHub';
import { AGARWOOD_HWAN } from '../_topics/content/agarwood-hwan';
import { inCategory, jaTopicMetadata, JA_BRAND_SUFFIX, toTopicProduct } from '../_topics/page-helpers';

export const dynamic = 'force-dynamic';

const OG_TITLE = '沈香丸の選び方 — 沈香丹の含有量・お召し上がり方';

export const metadata: Metadata = jaTopicMetadata({
  path: AGARWOOD_HWAN.path,
  title: `沈香丸の選び方 — 沈香丹の含有量・お召し上がり方まとめ${JA_BRAND_SUFFIX}`,
  ogTitle: OG_TITLE,
  description:
    '沈香丸（沈香丹）のラベルで沈香の含有量・1粒の重さを読み取る方法、原料の学名と証明書類の確認、沈香丹・気宝丹のお召し上がり方と注意事項。',
  keywords: ['沈香丸', '沈香丹', '沈香 丸薬', '沈香丹 含有量', '沈香丹 飲み方', '沈香丸 選び方', '気宝丹', 'アガロチャ沈香'],
  image: AGARWOOD_HWAN.heroImage?.src,
});

export default async function JaAgarwoodHwanPage() {
  const products = await readJaList<Product>('products');
  const pills = products
    .filter((p) => p.published !== false && p.slug && inCategory(p, ['환', '丸', 'Pill']))
    .map((p) => toTopicProduct(p, true));
  return <JaTopicHub content={AGARWOOD_HWAN} products={pills} />;
}
