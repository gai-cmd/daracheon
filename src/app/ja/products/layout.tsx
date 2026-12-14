import type { Metadata } from 'next';
import { JA_SITE_URL } from './_lib/ja-commerce';

export const metadata: Metadata = {
  title: { absolute: '沈香製品 — 「眞」沈香オイルカプセル・沈香オイル | 大羅天「眞」沈香' },
  description:
    '大羅天の沈香製品ラインアップ：オイルカプセル、沈香オイル、沈香水、沈香丸、沈香石けん、沈香スティック、ギフトセット。CITES・HACCP・オーガニック認証を受けた製品をご覧ください。',
  alternates: { canonical: `${JA_SITE_URL}/products` },
};

export default function JaProductsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
