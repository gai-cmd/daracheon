// 허브 하단 "あわせて読みたい" — src/content/topics/further-reading.ts 의 일본어판.
// 슬러그 목록은 원본을 그대로 쓰고, 중립 라벨만 번역한다. 제목은 일본어 블로그 데이터에서 읽는다.
import { readJaList } from '@/lib/ja/data';
import { pickPostsBySlug } from '@/lib/blog/post-seo';
import { applyNeutralLabels } from '@/content/topics/further-reading';
import type { BlogPost } from '@/types/blog';
import type { FurtherReadingPost } from '@/lib/blog/further-reading';

export {
  OIL_FURTHER_READING_SLUGS,
  VIETNAM_FURTHER_READING_SLUGS,
  BENEFITS_FURTHER_READING_SLUGS,
} from '@/content/topics/further-reading';

export const OIL_FURTHER_READING_LABELS_JA: Record<string, string> = {
  'agarwood-oil-hypoxia-gut-study': '沈香オイルと胃・腸に関する研究',
  'agarwood-oil-mental-health': '沈香オイルの香り成分と行動指標の研究',
  'agarwood-anxiety-depression-insomnia': '沈香オイルの香り成分に関する研究レビュー（Molecules, 2022）',
  'agarwood-oil-nanoemulsion-inflammation': '沈香オイルのナノエマルション研究 — ナノ技術への挑戦',
  'agarwood-nanoemulsion-anti-inflammatory-macrophages-lps': '沈香オイルのナノエマルションと免疫細胞の研究',
  'agarwood-nanoemulsion-protects-airway-cells-smoking': '沈香オイルのナノエマルションと気道細胞の研究',
  'agarwood-sesquiterpene-guide': '沈香の中核成分、セスキテルペン',
};

export const BENEFITS_FURTHER_READING_LABELS_JA: Record<string, string> = {
  'stress-brain': 'ストレスホルモンと培養神経細胞の研究',
  'new-agarwood-sesquiterpenes-protect-brain-neurons': '新規セスキテルペン12種の研究（Phytochemistry, 2025）',
  'agarwood-nanoemulsion-anti-inflammatory-macrophages-lps': '沈香オイルのナノエマルションと免疫細胞の研究',
  'agarwood-extract-obesity-antioxidant': '沈香抽出物の抗酸化・脂肪分解酵素阻害に関する研究',
};

/** 일본어 블로그 데이터(발행 글)에서 슬러그 목록을 제목으로 푼다. 없는 슬러그는 빠진다. */
export async function readJaFurtherReading(
  slugs: readonly string[],
  labels: Readonly<Record<string, string>> = {},
): Promise<FurtherReadingPost[]> {
  const posts = await readJaList<BlogPost>('blogPosts');
  return applyNeutralLabels(pickPostsBySlug(posts, slugs), labels);
}
