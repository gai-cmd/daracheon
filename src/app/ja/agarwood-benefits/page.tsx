import type { Metadata } from 'next';
import JaTopicHub from '../_topics/JaTopicHub';
import { AGARWOOD_BENEFITS } from '../_topics/content/agarwood-benefits';
import {
  BENEFITS_FURTHER_READING_LABELS_JA,
  BENEFITS_FURTHER_READING_SLUGS,
  readJaFurtherReading,
} from '../_topics/further-reading';
import { BENEFITS_REFERENCE_DOIS, pickVerifiedReferences } from '@/content/topics/benefits-references';
import { jaTopicMetadata, JA_BRAND_SUFFIX } from '../_topics/page-helpers';

// 효능 정보 허브 — 제품 영역 없음(원본과 같음).
export const revalidate = 300;

const REFERENCES = pickVerifiedReferences(BENEFITS_REFERENCE_DOIS);

export const metadata: Metadata = jaTopicMetadata({
  path: AGARWOOD_BENEFITS.path,
  title: `沈香の効能まとめ — 科学研究と伝統文献から見る沈香のはたらき${JA_BRAND_SUFFIX}`,
  ogTitle: '沈香の効能まとめ — 研究と伝統文献',
  description:
    '『東医宝鑑』などの伝統文献の記録と、細胞・動物を中心とする現代研究を分けて整理した沈香の効能ガイド。実験対象、副作用・注意事項、よくあるご質問。',
  keywords: ['沈香 効能', '沈香の効能', '沈香 効果', '沈香 論文', '沈香 東医宝鑑', '沈香 副作用', '沈香 注意事項', 'アガロチャ沈香'],
  image: AGARWOOD_BENEFITS.heroImage?.src,
});

export default async function JaAgarwoodBenefitsPage() {
  const furtherReading = await readJaFurtherReading(BENEFITS_FURTHER_READING_SLUGS, BENEFITS_FURTHER_READING_LABELS_JA);
  return <JaTopicHub content={AGARWOOD_BENEFITS} products={[]} furtherReading={furtherReading} references={REFERENCES} />;
}
