import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: { absolute: '沈香とは？ 定義・効能・等級・歴史の完全ガイド | ZOEL LIFE' },
  description:
    '韓国食品医薬品安全処（MFDS）告示に公式登録された沈香の定義、効能、文献、論文を網羅したガイドです。Aquilaria agallocha Roxburghを原料とする本物の沈香について詳しく解説します。',
  alternates: { canonical: 'https://zoellife.com/ja/about-agarwood' },
  openGraph: {
    title: '沈香とは？ 定義・効能・等級・歴史の完全ガイド | ZOEL LIFE',
    description: 'MFDS告示に公式登録された沈香の定義、効能、文献、論文を網羅したガイドです。',
    url: 'https://zoellife.com/ja/about-agarwood',
  },
};

export default function JaAboutAgarwoodLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
