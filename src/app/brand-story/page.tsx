import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { readSingleUncached } from '@/lib/db';
import JsonLd from '@/components/ui/JsonLd';
import { pageDateModified } from '@/lib/seo/sitemap-pages';
import { toOwnedThumbnailUrl, toUploadDateTime } from '@/lib/seo/video';
import BrandStoryClient from './BrandStoryClient';
import TopicLinks, { type TopicLink } from '@/components/seo/TopicLinks';
import type { ShowroomData } from '@/app/showroom/page';

export const dynamic = 'force-dynamic';

// 대라천 브랜드 공식 허브 — '대라천' 검색 시 공식 사이트임을 제목·설명에서 바로 드러낸다.
// 제목에 이미 '대라천'이 들어가므로 layout 템플릿 접미사(| 대라천 '참'침향)를 붙이지 않는다(absolute).
const BRAND_HUB_TITLE = '대라천 침향 공식 브랜드 — 베트남 직영 농장에서 조엘라이프까지';
// OG 제목 40자 이내(네이버 권고).
const BRAND_HUB_OG_TITLE = '대라천 침향 공식 브랜드 — 조엘라이프';

export const metadata: Metadata = {
  title: { absolute: BRAND_HUB_TITLE },
  description:
    "대라천 '참'침향은 조엘라이프 주식회사의 침향 브랜드이며 한국 공식 채널은 zoellife.com입니다. 베트남 5개 지역 200ha·400만 그루 직영 농장, 공정·연혁·인증을 한 페이지에.",
  keywords: [
    // 브랜드
    '대라천', '대라천 참침향', 'ZOEL LIFE', '조엘라이프', '대라천 브랜드 스토리', '大羅天', 'Đại La Thiên',
    // 원산지/농장
    '베트남 침향', '하띤성 농장', '베트남 하띤성 침향', '직영 농장 침향',
    '200ha 농장', '400만 그루',
    // 학명/공정
    'Aquilaria agallocha Roxburgh', '아퀼라리아 아갈로차 록스버그',
    '침향 농장', '침향 생산 공정', '침향 재배', '침향 수지 유도',
    '침향 증류', 'HACCP 침향', 'GMP 침향',
    // 신뢰/카테고리
    '침향 브랜드', '명품 침향 브랜드', '침향 브랜드 추천',
    '진짜 침향', '정품 침향', 'CITES 침향', 'OCOP 침향',
    // 20년 원료 원칙 (THE 20-YEAR PROOF)
    '20년 침향나무', '20년산 침향', '침향 수지 형성', '침향 수지 응집',
    '침향 수지 유도 시기', '성숙 침향나무', '아갈로차 수지 축적',
    '확인 가능한 침향', '추적 가능한 침향', '침향 이력 관리',
  ],
  alternates: withHreflang('https://zoellife.com/brand-story'),
  openGraph: {
    type: 'article',
    title: BRAND_HUB_OG_TITLE,
    description:
      '베트남 5개 지역 200ha 직영 농장에서 자란 400만 그루 침향나무 — 농장·공정·역사·인증·품질을 담은 대라천 브랜드 스토리.',
    url: 'https://zoellife.com/brand-story',
    siteName: '대라천 ZOEL LIFE',
    locale: 'ko_KR',
    images: [{
      url: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/brand/brand-story-hero.jpg',
      alt: "대라천 '참'침향 — 베트남 5개 지역 200ha 직영 침향 농장 25년 여정",
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND_HUB_OG_TITLE,
    description: '베트남 5개 지역 200ha 직영 농장에서 25년 이상 가꿔온 대라천 침향의 농장·공정·역사 이야기.',
    images: ['https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/brand/brand-story-hero.jpg'],
  },
};

// 하단 관련 링크 — 라벨·설명은 /about-agarwood 의 같은 카드 문구.
const RELATED_LINKS: TopicLink[] = [
  { href: '/vietnam-agarwood', label: '베트남 침향', desc: '천 년의 문헌이 기록한 침향의 주산지와 5개 직영 농장' },
  { href: '/about-agarwood', label: '침향이란?', desc: '학명·형성 과정·문헌·논문으로 보는 침향' },
  { href: '/products', label: '침향 제품', desc: '침향 오일·침향단·침향수·침향차 라인업' },
];

export interface Farm { name: string; nameVi: string; desc: string; image?: string }
export interface HistoryEra { era: string; items: string[]; description?: string; image?: string; imageCaption?: string }
export interface CertSection { title: string; items: string[]; body?: string }
export interface CertItem {
  name: string;
  nameEn: string;
  category: string;
  thumb: string;
  viewUrl: string;
  /** 인증서 번호 (예: TQC.19.1082-B, #12835, HA 616). 없으면 노출 생략 */
  certNumber?: string;
  /** 발급기관 (예: TQC GLOBAL, Cục Sở hữu trí tuệ Việt Nam). 없으면 노출 생략 */
  issuer?: string;
  /** 유효기간 표기 (예: "2024.08.27 ~ 2026.12.19", "20년 (2031.09.12까지)"). 없으면 노출 생략 */
  validity?: string;
}
export interface NarrativeParagraph { title: string; body: string }
/** thumbnail — 저장돼 있을 때만 VideoObject 로 내보낸다 (Blob·/public 만 허용). */
export interface ProcessVideo { id: string; title: string; thumbnail?: string }
export interface ProcessChapter { title: string; titleEn: string; description: string; videos: ProcessVideo[] }
export interface ProcessStat { value: string; label: string }
export interface ProcessStep { step: string; name: string; duration?: string; desc: string; image?: string }
export interface ProcessPhoto { src: string; caption?: string }
export interface ProcessGroup { title: string; titleEn: string; description: string; body?: string; image?: string; steps: ProcessStep[]; photos?: ProcessPhoto[] }
export interface BrandStoryTabHeroes {
  tab0?: string; // 브랜드 스토리
  tab1?: string; // 다양한 인증
  tab2?: string; // 생산 공정
  // 2026-08-16 — /about-agarwood 에서 이동해 온 '복용 및 사용법' 탭 히어로.
  tab3?: string; // 복용 및 사용법
}

/** 복용 및 사용법 — 제품별 복용 안내 한 줄. */
export interface UsageItem { product: string; instruction: string }
/**
 * 복용 및 사용법 탭. 2026-08-16 이전에는 /about-agarwood 6번째 탭이었고
 * CMS 데이터 없이 코드 기본값으로만 노출됐다. 브랜드 이야기로 이동하면서
 * 어드민(브랜드 이야기 편집 → 복용 및 사용법)에서 편집 가능해졌다.
 */
export interface UsageTab {
  tag?: string;
  title?: string;
  subtitle?: string;
  introLines?: string[];
  items: UsageItem[];
}

export interface PromoVideoItem {
  id: string;
  title: string;
  source?: string;
  date?: string;
  thumbnail?: string;
  excerpt?: string;
  url: string;
}

export interface PromoVideosData {
  num?: string;       // default '04'
  tag?: string;       // default 'VIDEOS'
  title?: string;     // default "대라천 '참'침향 브랜드 홍보영상"
  subtitle?: string;
  body?: string;
  items: PromoVideoItem[];
  /** 썸네일 그리드 아래에 전체 너비로 임베드되는 대표 영상 URL (선택). YouTube/Drive 임베드 지원 */
  featuredVideoUrl?: string;
  /** featuredVideoUrl 캡션 (선택) */
  featuredVideoTitle?: string;
}

export interface TwentyYearPrincipleSection {
  label: string;            // 'A' / 'B' / 'C' 등
  titleKr: string;
  titleEn?: string;
  body: string;
  image?: string;
  imageCaption?: string;
}
export interface TwentyYearPrinciple {
  tag: string;              // 'THE 20-YEAR PROOF'
  headlineLead: string;     // "침향은 비싼 것이 중요한 게 아닙니다."
  headlineBold: string;     // "확인 가능한 침향인지가 중요합니다."
  subtitle: string;         // "그래서 우리는 — 20년을 기다린 나무에만..."
  intro: string;            // 리드 문단
  heroImage?: string;
  heroCaption?: string;
  sections: TwentyYearPrincipleSection[];
  closing: string;          // 강조 박스 한 줄
  closingImage?: string;
}

export interface BrandStoryData {
  hero: { sectionTag: string; titleKr: string; titleEn?: string; subtitle: string; heroBg: string };
  tabHeroes?: BrandStoryTabHeroes;
  brandStoryTab: { headlineTitle: string; headlineSubtitle: string; sourceTag: string; sourceTitle: string; sourceBody: string };
  twentyYearPrinciple?: TwentyYearPrinciple;
  promoVideos?: PromoVideosData;
  farms: Farm[];
  historyTab: { tag: string; title: string; eras: HistoryEra[] };
  certificationsTab: { tag: string; title: string; subtitle: string; images?: string[]; imageLabels?: string[]; certs?: CertItem[]; sections: CertSection[] };
  qualityTab: { tag: string; title: string; subtitle: string; images: string[]; heavyMetals: string[]; paragraphs?: NarrativeParagraph[] };
  processTab: {
    tag: string;
    title: string;
    subtitle: string;
    heroVideo?: { id: string; title: string; body: string };
    stats?: ProcessStat[];
    videoChapters?: ProcessChapter[];
    /** 탭 상단 대표 이미지 캐러셀. 1장 이상이면 ChapterCarousel 로 표시 */
    heroImages?: string[];
    images: string[];
    steps: string[];
    processGroups?: ProcessGroup[];
    totalTimeLabel: string;
    totalTimeValue: string;
    totalTimeDesc: string;
    paragraphs?: NarrativeParagraph[];
  };
  usageTab?: UsageTab;
}

export default async function BrandStoryPage() {
  // unstable_cache 우회 — 외부 시드 스크립트로 blob 갱신 시 즉시 반영.
  const pagesData = await readSingleUncached<{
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
    '@id': 'https://zoellife.com/brand-story#page',
    name: BRAND_HUB_TITLE,
    description:
      "베트남 5개 지역 200ha·400만 그루 직영 농장에서 25년 이상 가꿔온 대라천 '참'침향의 여정.",
    url: 'https://zoellife.com/brand-story',
    inLanguage: 'ko-KR',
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
    name: '대라천 침향 생산 공정 영상',
    itemListElement: videoItems.map(({ v, thumbnailUrl }, i) => ({
      '@type': 'VideoObject',
      position: i + 1,
      name: v.title,
      description: `대라천 침향 생산 공정 — ${v.title}`,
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
      { '@type': 'ListItem', position: 1, name: '홈', item: 'https://zoellife.com' },
      { '@type': 'ListItem', position: 2, name: '브랜드 이야기', item: 'https://zoellife.com/brand-story' },
    ],
  };

  // Article — 브랜드 스토리는 long-form 콘텐츠 → Article 로 추가 노출.
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: "대라천 '참'침향 — 25년 브랜드 스토리",
    description:
      "베트남 5개 지역 200ha · 400만 그루 직영 농장에서 25년 이상 가꿔온 대라천 '참'침향의 여정.",
    inLanguage: 'ko-KR',
    isPartOf: { '@id': 'https://zoellife.com/#website' },
    // author·publisher 모두 root layout 의 #organization 엔티티를 참조 (옛 이름의 인라인 Organization 제거).
    author: { '@id': 'https://zoellife.com/#organization' },
    publisher: { '@id': 'https://zoellife.com/#organization' },
    mainEntityOfPage: 'https://zoellife.com/brand-story',
    about: { '@id': 'https://zoellife.com/#brand' },
    // 형제 페이지 about-agarwood 와 동일 콘텐츠 시기 — 발행/갱신일 명시(최신성 신호).
    // dateModified 는 어드민 저장 시각(brandStory·showroom 중 최근, sitemap lastmod 와 같은 키) — 기록이 없으면 기존 상수.
    datePublished: '2026-01-07',
    dateModified: pageDateModified(pagesData, '2026-04-17', 'brandStory', 'showroom'),
    image: 'https://zoellife.com/opengraph-image.jpg',
    keywords:
      '대라천, ZOEL LIFE, 조엘라이프, 침향 브랜드, 베트남 침향, 25년 침향, Aquilaria agallocha Roxburgh',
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
          <TopicLinks title="함께 읽으면 좋은 침향 이야기" links={RELATED_LINKS} />
        </div>
      </div>
    </>
  );
}
