import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { SITE_URL } from '@/lib/seo/image';
import JsonLd from '@/components/ui/JsonLd';
import { pageDateModified } from '@/lib/seo/sitemap-pages';
import { toOwnedThumbnailUrl, toUploadDateTime } from '@/lib/seo/video';
import BrandStoryClient from './_components/BrandStoryClient';
import TopicLinks, { type TopicLink } from '@/components/seo/TopicLinks';
import type { ShowroomData } from '@/app/showroom/page';
import type { BrandStoryData, ProcessVideo } from '@/app/brand-story/page';

export const dynamic = 'force-dynamic';

// 대라천 브랜드 공식 허브 — '대라천' 검색 시 공식 사이트임을 제목·설명에서 바로 드러낸다.
// 제목에 이미 '대라천'이 들어가므로 layout 템플릿 접미사(| 대라천 '참'침향)를 붙이지 않는다(absolute).
const BRAND_HUB_TITLE = '沈香ブランド「大羅天」公式サイト — ベトナム直営農場からZOEL LIFEへ';
// OG 제목 40자 이내(네이버 권고).
const BRAND_HUB_OG_TITLE = '沈香ブランド「大羅天」公式サイト — ZOEL LIFE';

export const metadata: Metadata = {
  title: { absolute: BRAND_HUB_TITLE },
  description:
    '大羅天（タラチョン）「眞」沈香は株式会社 ZOEL LIFEの沈香ブランドで、韓国の公式チャネルはzoellife.comです。ベトナム5地域・200ha・400万本の直営農場、生産工程・沿革・認証を1ページにまとめました。',
  keywords: [
    // ブランド
    '大羅天', '大羅天「眞」沈香', 'ZOEL LIFE', '株式会社 ZOEL LIFE', '大羅天 ブランドストーリー', 'Đại La Thiên',
    // 産地・農場
    'ベトナム沈香', 'ハティン省 農場', 'ベトナム ハティン省 沈香', '直営農場 沈香',
    '200ha 農場', '400万本',
    // 学名・工程
    'Aquilaria agallocha Roxburgh', 'アクイラリア・アガロチャ・ロクスバーグ',
    '沈香 農場', '沈香 生産工程', '沈香 栽培', '沈香 樹脂誘導',
    '沈香 蒸留', 'HACCP 沈香', 'GMP 沈香',
    // 信頼・カテゴリー
    '沈香 ブランド', '高級沈香ブランド', 'おすすめ沈香ブランド',
    '本物の沈香', '正規品 沈香', 'CITES 沈香', 'OCOP 沈香',
    // 20年原料の原則 (THE 20-YEAR PROOF)
    '樹齢20年 沈香樹', '20年物 沈香', '沈香 樹脂形成', '沈香 樹脂凝集',
    '沈香 樹脂誘導の時期', '成熟した沈香樹', 'アガロチャ 樹脂蓄積',
    '確認できる沈香', '追跡できる沈香', '沈香 履歴管理',
  ],
  alternates: withHreflang(`${SITE_URL}/ja/brand-story`),
  openGraph: {
    type: 'article',
    title: BRAND_HUB_OG_TITLE,
    description:
      'ベトナム5地域・200haの直営農場で育つ400万本の沈香樹 — 農場・工程・歴史・認証・品質をまとめた大羅天のブランドストーリー。',
    url: `${SITE_URL}/ja/brand-story`,
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    images: [{
      url: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/brand/brand-story-hero.jpg',
      alt: '大羅天「眞」沈香 — ベトナム5地域・200haの直営沈香農場、25年の歩み',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND_HUB_OG_TITLE,
    description: 'ベトナム5地域に広がる総面積200haの直営農場で、25年以上にわたり沈香を育ててきた大羅天の歩みと生産工程をご紹介します。',
    images: ['https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/brand/brand-story-hero.jpg'],
  },
};

// 하단 관련 링크 — 라벨·설명은 /ja/about-agarwood 의 같은 카드 문구(일본어).
const RELATED_LINKS: TopicLink[] = [
  { href: jaHref('/vietnam-agarwood'), label: 'ベトナム沈香', desc: '千年の文献が記す沈香の主産地と、5つの直営農場' },
  { href: jaHref('/about-agarwood'), label: '沈香とは？', desc: '学名・形成過程・文献・論文で見る沈香' },
  { href: jaHref('/products'), label: '沈香製品', desc: '沈香オイル・沈香丹・沈香水・沈香茶のラインアップ' },
];

// 데이터 타입은 원본 /brand-story/page.tsx 의 정의를 그대로 쓴다(같은 데이터 구조).

export default async function JaBrandStoryPage() {
  // 일본어판 정적 번역 데이터(src/content/ja/pages.json).
  const pagesData = await readJaSingle<{
    aboutAgarwood: unknown;
    brandStory: BrandStoryData;
    showroom?: ShowroomData;
  }>('pages');
  const data: BrandStoryData | null = pagesData?.brandStory ?? null;
  const showroom: ShowroomData | null = pagesData?.showroom ?? null;

  // AboutPage JSON-LD — 브랜드 개요 엔티티. AI Overview 가 회사 기원·규모를 직접 인용.
  const aboutPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${SITE_URL}/ja/brand-story#page`,
    name: BRAND_HUB_TITLE,
    description:
      'ベトナム5地域・200ha・400万本の直営農場で、25年以上育ててきた大羅天「眞」沈香の歩み。',
    url: `${SITE_URL}/ja/brand-story`,
    inLanguage: 'ja-JP',
    isPartOf: { '@id': 'https://zoellife.com/#website' },
    // 회사 엔티티는 root layout 의 #organization (홈) / company 페이지의 #localbusiness (지점)
    // 양쪽에 정의돼 있다. 브랜드 스토리는 회사 자체에 대한 페이지이므로 #organization 참조.
    about: { '@id': 'https://zoellife.com/#organization' },
    mainEntity: { '@id': 'https://zoellife.com/#brand' },
  };

  // VideoObject 그룹 — brandStory processTab 영상 (AI 영상 검색 노출)
  // 썸네일은 Blob·/public 만 허용(외부 CDN 금지) — 유효한 썸네일이 없는 영상은 VideoObject 에서 뺀다.
  // (예전엔 lh3.googleusercontent.com Drive 썸네일을 조합해 넣었다.)
  const videoItems = (data?.processTab?.videoChapters?.flatMap((ch) => ch.videos) ?? [])
    .map((v) => ({ v, thumbnailUrl: toOwnedThumbnailUrl(v.thumbnail, 'https://zoellife.com') }))
    .filter((x): x is { v: ProcessVideo; thumbnailUrl: string } => Boolean(x.thumbnailUrl));
  const videoJsonLd = videoItems.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '大羅天 沈香 生産工程の映像',
    itemListElement: videoItems.map(({ v, thumbnailUrl }, i) => ({
      '@type': 'VideoObject',
      position: i + 1,
      name: v.title,
      description: `大羅天 沈香 生産工程 — ${v.title}`,
      contentUrl: `https://drive.google.com/file/d/${v.id}/view`,
      embedUrl: `https://drive.google.com/file/d/${v.id}/preview`,
      uploadDate: toUploadDateTime('2026-04-11'),
      thumbnailUrl,
    })),
  } : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
      { '@type': 'ListItem', position: 2, name: 'ブランドストーリー', item: `${SITE_URL}/ja/brand-story` },
    ],
  };

  // Article — 브랜드 스토리는 long-form 콘텐츠 → Article 로 추가 노출.
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: '大羅天「眞」沈香 — 25年のブランドストーリー',
    description:
      'ベトナム5地域・200ha・400万本の直営農場で、25年以上育ててきた大羅天「眞」沈香の歩み。',
    inLanguage: 'ja-JP',
    isPartOf: { '@id': 'https://zoellife.com/#website' },
    // author·publisher 모두 root layout 의 #organization 엔티티를 참조 (옛 이름의 인라인 Organization 제거).
    author: { '@id': 'https://zoellife.com/#organization' },
    publisher: { '@id': 'https://zoellife.com/#organization' },
    mainEntityOfPage: `${SITE_URL}/ja/brand-story`,
    about: { '@id': 'https://zoellife.com/#brand' },
    // 형제 페이지 about-agarwood 와 동일 콘텐츠 시기 — 발행/갱신일 명시(최신성 신호).
    // dateModified 는 어드민 저장 시각(brandStory·showroom 중 최근, sitemap lastmod 와 같은 키) — 기록이 없으면 기존 상수.
    datePublished: '2026-01-07',
    dateModified: pageDateModified(pagesData, '2026-04-17', 'brandStory', 'showroom'),
    image: 'https://zoellife.com/opengraph-image.jpg',
    keywords:
      '大羅天, ZOEL LIFE, 沈香ブランド, ベトナム沈香, 25年の沈香, Aquilaria agallocha Roxburgh',
  };

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <JsonLd data={aboutPageJsonLd} />
      {videoJsonLd && <JsonLd data={videoJsonLd} />}
      <JsonLd data={breadcrumbJsonLd} />
      <BrandStoryClient data={data} showroom={showroom} />
      {/* 전역 CSS 가 main > section:first-of-type, main > div > section:first-of-type 에 물결 장식을 붙이므로 두 겹 감싼다 */}
      <div>
        <div>
          <TopicLinks title="あわせて読みたい沈香のお話" links={RELATED_LINKS} />
        </div>
      </div>
    </>
  );
}
