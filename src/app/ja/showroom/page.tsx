import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import JsonLd from '@/components/ui/JsonLd';
import TopicLinks from '@/components/seo/TopicLinks';
import type { ShowroomData } from '@/app/showroom/page';
import { JA_LOCALE, JA_SITE_NAME, JA_SITE_URL } from '../products/_lib/ja-commerce';
import ShowroomClient from './_components/ShowroomClient';

export const dynamic = 'force-dynamic';

const OG_IMAGE = 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/showroom/showroom-01.jpg';

export const metadata: Metadata = {
  title: { absolute: '大羅天 沈香ショールーム — ZOEL LIFE Showroom | 大羅天「眞」沈香' },
  description:
    'ベトナムの直営農場で歩んだ25年の集大成 — 原木・樹脂・蒸留オイル・完成品の全ラインアップから香りの体験まで、大羅天「眞」沈香ショールームを写真でご覧ください。',
  keywords: [
    '大羅天 沈香 ショールーム', '大羅天 ショールーム', 'ZOEL LIFE ショールーム',
    'ベトナム 沈香 展示館', 'ドンナイ 大羅天', 'アオザイ姿のガイド', '沈香 香り体験',
    'Daeracheon Agarwood Showroom', '大羅天 沈香 展示場', 'ショールーム',
  ],
  alternates: withHreflang(`${JA_SITE_URL}/showroom`),
  openGraph: {
    type: 'article',
    title: '大羅天「眞」沈香ショールーム — 千年の香りを直接体験',
    description:
      'ベトナム・ドンナイ省の直営本館で出会う、大羅天沈香の全ラインアップ・原木・蒸留・香りの体験。本物の沈香に触れられるショールームを写真でご紹介します。',
    url: `${JA_SITE_URL}/showroom`,
    siteName: JA_SITE_NAME,
    locale: JA_LOCALE,
    images: [{
      url: OG_IMAGE,
      alt: '大羅天「眞」沈香ショールーム — ベトナム直営本館の沈香製品や原木の展示、蒸留工程の紹介、香りの体験',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '大羅天 沈香ショールーム — ZOEL LIFE Showroom',
    description: 'ベトナムの直営本館 — 沈香の原木・蒸留・香りの体験までをひとつの空間に。',
    images: [OG_IMAGE],
  },
};

export default async function JaShowroomPage() {
  const pagesData = await readJaSingle<{ showroom: ShowroomData }>('pages');
  const data: ShowroomData | null = pagesData?.showroom ?? null;

  const placeJsonLd = data ? {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: '大羅天「眞」沈香ショールーム',
    description: data.intro?.body?.slice(0, 200) ?? '',
    url: `${JA_SITE_URL}/showroom`,
    image: data.gallery?.slice(0, 6).map((g) => g.src) ?? [],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'VN',
      addressLocality: 'Đồng Nai',
    },
    openingHours: 'Mo-Su 10:00-18:00',
  } : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: JA_SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'ショールーム', item: `${JA_SITE_URL}/showroom` },
    ],
  };

  return (
    <>
      {placeJsonLd && <JsonLd data={placeJsonLd} />}
      <JsonLd data={breadcrumbJsonLd} />
      <ShowroomClient data={data} />
      {/* 전역 CSS 가 main > section:first-of-type 에 물결 장식을 붙이므로 두 겹 감싼다 (원본과 동일) */}
      <div>
        <div>
          <TopicLinks
            title="あわせて読みたい沈香のお話"
            links={[{ href: jaHref('/products'), label: '沈香製品', desc: '沈香オイル・沈香丹・沈香水・沈香茶のラインアップ' }]}
          />
        </div>
      </div>
    </>
  );
}
