import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import Image from 'next/image';
import { readJaList, readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { SITE_URL } from '@/lib/seo/image';
import JsonLd from '@/components/ui/JsonLd';
import type { FaqItem } from '@/data/company';
import styles from '@/styles/zoel/story-page.module.css';
import CompanyContactSection from './_components/CompanyContactSection';
import type { SupportData } from '@/app/company/CompanyContactSection';

export const dynamic = 'force-dynamic';

interface FaqItemWithMeta extends FaqItem {
  id?: string;
  category?: string;
}

export const metadata: Metadata = {
  title: { absolute: "会社概要 — 株式会社 ZOEL LIFE | 大羅天「眞」沈香" },
  description:
    '沈香ブランド「大羅天（タラチョン）」を展開する株式会社 ZOEL LIFEの会社概要・お問い合わせ・よくあるご質問・アクセス。ベトナム5地域に総面積200haの直営農場を構え、25年以上にわたり栽培から製品化までを自社で手がける高級沈香専門ブランドです。',
  keywords: [
    '大羅天', '大羅天 会社', '大羅天 本社', 'ZOEL LIFE', 'ZOEL LIFE 会社', '株式会社 ZOEL LIFE', 'ZOEL LIFE 会社概要',
    '沈香 会社', '沈香 専門会社', '沈香 ブランド 会社',
    'ベトナム沈香 会社', 'ハティン 沈香 会社',
    '大羅天 お問い合わせ', '大羅天 FAQ', '沈香 お問い合わせ',
  ],
  alternates: withHreflang(`${SITE_URL}/ja/company`),
  openGraph: {
    type: 'website',
    title: '会社概要 — 株式会社 ZOEL LIFE',
    description: 'ベトナム5地域・200haの直営農場、25年以上 — 産地からグローバル流通まで手がけるプレミアム沈香専門ブランド、ZOEL LIFEの会社概要です。',
    url: `${SITE_URL}/ja/company`,
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    images: [{
      url: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/company-hero-default.jpg',
      alt: '株式会社 ZOEL LIFE 大羅天 — ベトナムで25年以上にわたり農場を直営する高級沈香ブランド',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '会社概要 — 株式会社 ZOEL LIFE',
    description: 'ベトナム5地域・200haの直営農場、25年以上 — プレミアム沈香専門ブランドの会社概要。',
    images: ['https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/company-hero-default.jpg'],
  },
};

// LocalBusiness + Organization + BreadcrumbList 통합 JSON-LD
// Naver/Google 지식 그래프 카드, "회사 소개 박스" 노출 + AI Overview 엔티티 매칭.
const companyJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'LocalBusiness',
      '@id': 'https://zoellife.com/#localbusiness',
      // 루트 layout 의 #organization 과 동일 실체. parentOrganization 으로 연결해
      // Knowledge Graph 가 두 노드를 동일 엔티티로 통합.
      parentOrganization: { '@id': 'https://zoellife.com/#organization' },
      name: '株式会社 ZOEL LIFE（ZOEL LIFE Co., Ltd.）',
      alternateName: ['大羅天', 'ZOEL LIFE', '大羅天（タラチョン）'],
      description:
        'ベトナム5地域の直営農場で生産した大羅天「眞」沈香を輸入・販売する、株式会社 ZOEL LIFEの本社。',
      url: 'https://zoellife.com',
      // 로고/대표 이미지는 우리 인프라에 실제로 존재하는 파일만 참조한다.
      // (이전: /images/logo.png · /images/og-default.jpg 는 파일 없음 — 404)
      logo: 'https://zoellife.com/images/ZOEL-LIFE-logo.png',
      image: 'https://zoellife.com/opengraph-image.jpg',
      telephone: '+82-2-858-2026',
      // 공개 이메일 없음 — 문의는 이 페이지의 문의하기 폼(#contact)으로 받는다.
      founder: {
        '@type': 'Person',
        name: '박병주（パク・ビョンジュ）',
        jobTitle: '代表',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'ポッコッ路36ギル30、1511号',
        addressLocality: '衿川区',
        addressRegion: 'ソウル特別市',
        addressCountry: 'KR',
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '18:00',
        },
      ],
      areaServed: ['KR', 'VN'],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: '大羅天 沈香製品',
        url: `${SITE_URL}${jaHref('/products')}`,
      },
      // sameAs 는 외부 프로필 링크용 — 자기 사이트(zoellife.com)를 가리키던 항목은 제거.
      // 외부 채널(인스타·유튜브)은 루트 layout 의 #organization sameAs 가 담당한다.
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
        { '@type': 'ListItem', position: 2, name: '会社概要', item: `${SITE_URL}/ja/company` },
      ],
    },
  ],
};

interface CompanyChapter {
  num: string;
  tag: string;
  title: string;
  body: string;
  image?: string;
}

interface CompanyHero {
  kicker: string;
  titleLine1: string;
  titleEmphasis: string;
  lede: string;
  heroImage?: string;
}

interface CompanyData {
  hero?: CompanyHero;
  chapters?: CompanyChapter[];
}

const DEFAULT_HERO: CompanyHero = {
  kicker: '会社概要 · About Us',
  titleLine1: '本物を証明することに',
  titleEmphasis: '25年を捧げて',
  lede:
    '大羅天 ZOEL LIFE Co., Ltd. — ベトナムの直営農場を基盤とする沈香専門企業です。原料の栽培から製品化までの全工程を自社で管理し、韓国食品医薬品安全処（MFDS）が告示した規格集に記載のある沈香のみを取り扱っています。',
};

const DEFAULT_CHAPTERS: CompanyChapter[] = [
  {
    num: '01',
    tag: 'About',
    title: '会社概要',
    body: '大羅天 ZOEL LIFE Co., Ltd.は、ベトナム5地域の直営農場で生産した大羅天「眞」沈香を輸入・販売する沈香専門企業です。「本物を証明する」というただ一つの原則のもと、25年にわたり産地・原料・製造・試験の4段階検証体制を築いてきました。',
  },
  {
    num: '02',
    tag: 'Leadership',
    title: '代表者 · 박병주（パク・ビョンジュ）',
    body: '株式会社 ZOEL LIFE 代表者 박병주（パク・ビョンジュ）。原料の生産からブランド企画、マーケティング、オンライン・実店舗での販売、カスタマーサービスに至るまで、全工程を責任をもって管理しています。',
  },
  {
    num: '03',
    tag: '認証',
    title: '公式認証・登録',
    body: 'CITES登録 VN-2008-AAR-003 · ベトナム農業省 輸出許可 EXP-VN-2024-112 · 韓国食品医薬品安全処（MFDS）健康機能食品 専門製造業許可 · ISO 22000 食品安全マネジメントシステム · HACCP認証製造施設。すべての認証書は、本社または当サイトの「検証」メニューで証明書の原本画像をご確認いただけます。',
  },
];

interface ProductCategoryRow {
  id: string;
  label: string;
  labelEn?: string;
}

export default async function JaCompanyPage() {
  const [pagesData, settings, faqItems, productCategories] = await Promise.all([
    // 일본어판 정적 번역 데이터(src/content/ja).
    readJaSingle<{ company?: CompanyData; support?: SupportData }>('pages'),
    readJaSingle<{ brandLogo?: string; companyLogo?: string }>('company'),
    readJaList<FaqItemWithMeta>('faq'),
    readJaList<ProductCategoryRow>('productCategories'),
  ]);

  const brandLogo = settings?.brandLogo || '/images/logo-brand.png';
  const companyLogo = settings?.companyLogo ?? '';

  const hero: CompanyHero = pagesData?.company?.hero
    ? { ...DEFAULT_HERO, ...pagesData.company.hero }
    : DEFAULT_HERO;
  const chapters: CompanyChapter[] =
    pagesData?.company?.chapters && pagesData.company.chapters.length > 0
      ? pagesData.company.chapters
      : DEFAULT_CHAPTERS;
  // 문의 폼의 "관심 제품 / 제목" 드롭다운은 /admin/products 의 카테고리 관리에서 단일 소스로 제공.
  // 'all' 은 필터 전용이라 제외. 카테고리가 비어 있을 때만 support.productOptions 로 폴백.
  const categoryOptions = productCategories
    .filter((c) => c.id && c.id !== 'all' && c.label)
    .map((c) => c.label);
  const supportBase = pagesData?.support ?? null;
  const supportData: SupportData | null = supportBase
    ? { ...supportBase, productOptions: categoryOptions.length > 0 ? categoryOptions : supportBase.productOptions }
    : categoryOptions.length > 0
      ? { productOptions: categoryOptions }
      : null;

  // FAQPage JSON-LD — 실제 DB 데이터 기반 동적 생성.
  // /support 통합으로 회사소개 페이지가 FAQ 의 정식 위치가 됨.
  const faqJsonLd =
    faqItems.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${SITE_URL}/ja/company#faq`,
          inLanguage: 'ja-JP',
          isPartOf: { '@id': 'https://zoellife.com/#website' },
          about: { '@id': 'https://zoellife.com/#brand' },
          mainEntity: faqItems.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }
      : null;

  return (
    <>
      <JsonLd data={companyJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      {/* HERO */}
      <section className={`${styles.hero} orn-grain orn-grain--faint`} style={{ paddingBottom: '40px' }}>
        {hero.heroImage && (
          <Image
            src={hero.heroImage}
            alt="ZOEL LIFE 大羅天 会社概要 メインイメージ"
            fill
            sizes="100vw"
            priority
            style={{ objectFit: 'cover', objectPosition: 'center', opacity: 0.7 }}
          />
        )}
        <div
          className="orn-plume"
          aria-hidden
          style={{ right: '4%', bottom: '-80px', opacity: 0.42, zIndex: 1 }}
        />
        <div className={styles.wrap}>
          <div className={styles.kicker}>{hero.kicker}</div>
          <div className={styles.heroMain}>
            <h1>
              {hero.titleLine1}
              <br />
              <em>{hero.titleEmphasis}</em>
            </h1>
            <p className={styles.lede}>{hero.lede}</p>
          </div>
        </div>
      </section>

      {/* CHAPTERS — 01 회사소개 에 브랜드/회사 로고 크게 배치 */}
      {chapters.map((ch, i) => {
        const isFirstChapter = i === 0 || ch.num === '01';
        const showLogos = isFirstChapter && (brandLogo || companyLogo);
        return (
          <section
            key={`${ch.num}-${i}`}
            className={`${styles.chapter} ${i % 2 === 1 ? styles.chapterAlt : ''}`}
          >
            <div className={styles.wrap}>
              <div className={styles.chapterGrid}>
                <div>
                  <div className={styles.chapterNum}>{ch.num}</div>
                  <div className={styles.chapterTag}>{ch.tag}</div>
                </div>
                <div className={styles.chapterBody}>
                  {/* 섹션 제목 = H1 다음 단계(h2). .chapterBody h2 는 기존 h3 와 동일 스타일. */}
                  <h2>{ch.title}</h2>
                  {showLogos && (
                    <div
                      style={{
                        margin: '24px 0 36px',
                        padding: '40px 48px',
                        background: 'rgba(212,168,67,0.05)',
                        border: '1px solid rgba(212,168,67,0.2)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 28,
                      }}
                    >
                      <img
                        src={brandLogo}
                        alt="株式会社 ZOEL LIFE"
                        style={{
                          height: 'clamp(64px, 10vw, 96px)',
                          width: 'auto',
                          objectFit: 'contain',
                          display: 'block',
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                        <span
                          style={{
                            fontFamily: "var(--font-sans), sans-serif",
                            fontSize: 'clamp(1.2rem, 2.5vw, 1.7rem)',
                            fontWeight: 500,
                            letterSpacing: '0.04em',
                            color: '#fff',
                            lineHeight: 1,
                          }}
                        >
                          株式会社 ZOEL LIFE
                        </span>
                        <span
                          style={{
                            fontFamily: "var(--font-mono), ui-monospace, monospace",
                            fontSize: 'clamp(0.7rem, 1.2vw, 0.9rem)',
                            fontWeight: 400,
                            letterSpacing: '0.32em',
                            textTransform: 'uppercase',
                            color: 'var(--accent)',
                            lineHeight: 1,
                          }}
                        >
                          ZOEL LIFE
                        </span>
                      </div>
                    </div>
                  )}
                  {ch.image && !showLogos && (
                    <div style={{ margin: '24px 0', position: 'relative', width: '100%', maxWidth: 560, aspectRatio: '16/9', overflow: 'hidden' }}>
                      <img src={ch.image} alt={ch.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </div>
                  )}
                  <p>{ch.body}</p>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {/* CONTACT — 문의 양식 + 전화 + 회사 정보 + 지도 + FAQ (구 /support 통합) */}
      <CompanyContactSection faqItems={faqItems} supportData={supportData} />
    </>
  );
}
