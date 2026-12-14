import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo/image';

export const metadata: Metadata = {
  title: { absolute: 'ブランドストーリー — 25年の信念、自然が育む本物の価値 | ZOEL LIFE' },
  description:
    '大羅天「眞」沈香のブランドストーリー。ベトナム5地域（ハティン・ドンナイ・ニャチャン・フーコック・ラムドン）、合計200ha・400万本規模の直営農場で25年以上育ててきた沈香と、国際認証、生産工程をご紹介します。',
  alternates: { canonical: `${SITE_URL}/ja/brand-story` },
};

export default function JaBrandStoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
