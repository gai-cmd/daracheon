import type { Metadata } from 'next';
import Image from 'next/image';
import { readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { SITE_URL } from '@/lib/seo/image';
import JsonLd from '@/components/ui/JsonLd';
import styles from '@/styles/zoel/story-page.module.css';
import TopicLinks from '@/components/seo/TopicLinks';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: "ベトナム沈香農場・生産工程 — 5つの直営農場200ha | 大羅天「眞」沈香" },
  description:
    'ベトナムのハティン・ドンナイ・ニャチャン・フーコック・ラムドンにある5つの直営農場、200ha・400万本。苗木から蒸留まで、生産の現場を公開します。',
  keywords: [
    '沈香 農場', 'ベトナム沈香 農場', 'ハティン 沈香 農場', 'ハティン省 沈香',
    '沈香 生産工程', '沈香 製造工程', '沈香 加工',
    '沈香 栽培', '沈香 樹脂誘導', '沈香 蒸留', '沈香 HACCP', '沈香 GMP',
    '大羅天 農場', 'ZOEL LIFE 農場',
    '原産地 沈香', 'CITES 沈香', 'Aquilaria agallocha Roxburgh 農場',
  ],
  alternates: { canonical: `${SITE_URL}/ja/process` },
  openGraph: {
    type: 'article',
    url: `${SITE_URL}/ja/process`,
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    title: '沈香農場・生産工程 — ベトナムの直営農場5か所・総面積200ha',
    description: 'ベトナムにある5つの直営農場。総面積200haに400万本の沈香樹が育ちます。苗木から蒸留までの生産現場。',
    images: [{
      url: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/agarwood-farm-hatinh.jpg',
      alt: 'ベトナム5地域・200haの直営沈香農場 — 大羅天の生産工程',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '沈香農場・生産工程 — ベトナムの直営農場5か所・総面積200ha',
    description: 'ベトナムにある5つの直営農場。総面積200haに400万本の沈香樹が育ちます。苗木から蒸留までの生産現場。',
    images: ['https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/agarwood-farm-hatinh.jpg'],
  },
};

interface ProcessHero {
  kicker: string;
  titleLine1: string;
  titleEmphasis: string;
  latLabel: string;
  lede: string;
  heroImage?: string;
}

interface ProcessChapter {
  num: string;
  tag: string;
  title: string;
  body: string;
  stats?: { value: string; label: string }[];
  imageSrc?: string;
  imageAlt?: string;
  imageCaption?: string;
}

interface ProductionVideo {
  id: string;
  title: string;
}

interface CertSection {
  title: string;
  items: string[];
}

interface CertExtraSection {
  images: string[];
}

interface ProcessData {
  hero?: ProcessHero;
  chapters?: ProcessChapter[];
  productionVideos?: { num: string; tag: string; title: string; body: string; items: ProductionVideo[] };
  certifications?: { num: string; tag: string; title: string; body: string; sections: CertSection[]; images: string[]; extraSection?: CertExtraSection };
}

const DEFAULT_HERO: ProcessHero = {
  kicker: '沈香農場のお話 · Farm Story',
  titleLine1: 'ベトナムにある5つの直営農場の',
  titleEmphasis: '200ヘクタール、25年の歳月',
  latLabel: 'Lat 18° N · Ha Tinh, Vietnam',
  lede:
    'ホーチミンから北へ500km、ベトナム中部のハティン（Ha Tinh）— 年平均湿度84%、標高300〜600mの亜熱帯林。沈香樹の内部に樹脂がじっくりと蓄積するのに適した気候です。大羅天はこの地で25年にわたり直営農場を運営しています。',
};

// 폴백 기본값 — 데이터(pages.process.chapters)가 비었을 때만 쓰인다.
// 원본의 외부 CDN(Drive·Cloudinary) 이미지 URL 은 헌법(외부 CDN 금지)에 따라 복제하지 않았다.
const DEFAULT_CHAPTERS: ProcessChapter[] = [
  {
    num: '01',
    tag: 'Location',
    title: '北緯18° — 沈香を育む亜熱帯の気候',
    body: 'アクイラリア・アガロチャ（Aquilaria agallocha Roxburgh）は、北緯10°〜22°の亜熱帯林でのみ天然の樹脂をつくります。ベトナムのハティンはその中でも年平均降水量は2,400mm、年間の霧日数は180日 — 樹脂が木の内部にじっくりと蓄積するのに適した微気候に恵まれた、ベトナム北中部を代表する沈香の産地です。',
    imageAlt: 'ベトナム・ハティン（Ha Tinh）の直営農場',
    imageCaption: 'ハティン · Ha Tinh · 直営農場',
  },
  {
    num: '02',
    tag: 'Scale',
    title: '直営200ha · 約400万本',
    body: '農場は、CITES（ワシントン条約）に基づき、登録番号VN-2008-AAR-003で登録された造林地です。平均樹齢18年以上の成木400万本が、樹脂が自然に蓄積する環境で育っており、収穫するのは年間平均わずか180本です。',
    stats: [
      { value: '200', label: 'ha' },
      { value: '4M', label: 'trees' },
    ],
    imageAlt: 'ドンナイ（Dong Nai）の戦略栽培拠点',
    imageCaption: 'ドンナイ · Dong Nai · 戦略栽培拠点',
  },
  {
    num: '03',
    tag: 'Partnership',
    title: '現地コミュニティとの25年',
    body: '農場の管理は、ハティン地域で提携する地元の62世帯が担っています。25年間ともに働いてきた彼らには、現地で充実した医療・教育面の支援を行っています。「本物の沈香は、人と自然の両方が健やかであるときにだけ生まれます」',
    stats: [{ value: '62', label: 'families' }],
    imageAlt: 'ニャチャン（Nha Trang）の高品質原料産地',
    imageCaption: 'ニャチャン · Nha Trang · 高品質原料産地',
  },
  {
    num: '04',
    tag: 'Verification',
    title: '4段階の産地検証',
    body: 'GPS座標で木ごとの位置を記録し、収穫時には木のIDと樹脂含有量をデータベースに入力します。ベトナム農業省の検査証を取得した後、韓国への輸入時には、韓国食品医薬品安全処（MFDS）による検査の段階で再度確認します。製品のロット番号で、これらすべての履歴をどなたでも照会できます。',
    stats: [{ value: '4', label: 'steps' }],
    imageAlt: 'ラムドン（Lam Dong）の高地栽培に特化した農場',
    imageCaption: 'ラムドン · Lam Dong · 高地栽培に特化した農場',
  },
];

const DEFAULT_VIDEOS: NonNullable<ProcessData['productionVideos']> = {
  num: '05',
  tag: 'Videos',
  title: '映像で見る沈香の生産現場',
  body: 'ベトナム5地域の直営農場で、植樹から25年にわたる自然熟成まで、沈香樹（Aquilaria agallocha Roxburgh）が育つ農場の様子を映像でご紹介します。',
  items: [
    { id: '1nhqc4UMyUUgBJKwMBX8pPabVgj_M231g', title: 'ハティン省の大規模栽培地 ドローン撮影' },
    { id: '1oKXg0SyCbFy63C8hzQrPBs7THV4xIROE', title: '沈香樹の植え付けと日々の水やり' },
    { id: '1p8OQBwzt57lH6mF8zZFDMuAGttqNATze', title: 'ドンナイ省の戦略栽培拠点' },
    { id: '1IuUk2qrtyhE831wIZhFZkGngDx_hfON7', title: 'ニャチャンの高品質原料産地' },
    { id: '1dBm27G-X2cLWy5ISGCMcpRXRzsFlLlwg', title: 'フーコックの海洋性気候の栽培地' },
    { id: '13zJY7WQ6rVNQVAROdcgle4M5FQhvQ1fJ', title: 'ラムドンの高地栽培に特化した農場' },
  ],
};

const DEFAULT_CERTS: NonNullable<ProcessData['certifications']> = {
  num: '06',
  tag: 'Certifications',
  title: '信頼の証 — 世界が認める品質',
  body: 'CITES栽培施設の登録から、ISO/IEC 17025:2017に基づくTSLの試験体制で実施した安全性試験、重金属8種すべて不検出まで。大羅天のすべての製品は、ロット番号で履歴を照会できます。',
  sections: [
    {
      title: '国際取引・技術特許',
      items: ['CITES IIA-DNI-007', '樹脂誘導特許 第12835号'],
    },
    {
      title: '品質保証',
      items: ['Organic', 'HACCP', 'OCOP', '2025年 アジアのトップ10ブランドに選出'],
    },
    {
      title: '安全性試験',
      items: ['TSL ISO/IEC 17025:2017', '重金属8種すべて不検出'],
    },
  ],
  images: [
    '/uploads/misc/kfda-doc-1.jpg',
    '/uploads/misc/kfda-doc-2.jpg',
    '/uploads/misc/kfda-doc-3.jpg',
    '/uploads/misc/kfda-doc-4.jpg',
  ],
};

export default async function JaProcessPage() {
  const pagesData = await readJaSingle<{ process?: ProcessData }>('pages');
  const hero = pagesData?.process?.hero ?? DEFAULT_HERO;
  const chapters =
    pagesData?.process?.chapters && pagesData.process.chapters.length > 0
      ? pagesData.process.chapters
      : DEFAULT_CHAPTERS;
  const videos = pagesData?.process?.productionVideos ?? DEFAULT_VIDEOS;
  const certs = pagesData?.process?.certifications ?? DEFAULT_CERTS;

  // HowTo JSON-LD — AI Overview / SGE 가 침향 생산 공정 단계를 직접 인용.
  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: '大羅天 沈香の生産工程',
    description:
      'ベトナム5地域・200haの直営農場で、植樹から収穫・検証まで25年をかける大羅天 沈香の全工程。',
    totalTime: 'P25Y',
    step: chapters.map((ch, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: ch.title,
      text: ch.body,
      ...(ch.imageSrc ? { image: ch.imageSrc } : {}),
    })),
  };

  // VideoObject 그룹 — /process 에 embedded Google Drive 영상을 AI 인용 가능하게.
  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: videos.title,
    itemListElement: videos.items.map((v, i) => ({
      '@type': 'VideoObject',
      position: i + 1,
      name: v.title,
      description: `${videos.title} — ${v.title}`,
      contentUrl: `https://drive.google.com/file/d/${v.id}/view`,
      embedUrl: `https://drive.google.com/file/d/${v.id}/preview`,
      uploadDate: '2026-04-11',
      thumbnailUrl: `https://lh3.googleusercontent.com/d/${v.id}=w1280`,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
      { '@type': 'ListItem', position: 2, name: '沈香農場のお話', item: `${SITE_URL}/ja/process` },
    ],
  };

  // Article — 콘텐츠 자체를 권위 있는 출판물로 선언 → AI 답변에서 단독 인용 가능.
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: '沈香農場・生産工程 — ベトナムの直営農場5か所・総面積200ha',
    description: hero.lede,
    image: hero.heroImage ?? chapters[0]?.imageSrc,
    inLanguage: 'ja-JP',
    isPartOf: { '@id': 'https://zoellife.com/#website' },
    author: { '@type': 'Organization', name: '大羅天 ZOEL LIFE', url: 'https://zoellife.com' },
    publisher: { '@id': 'https://zoellife.com/#organization' },
    mainEntityOfPage: `${SITE_URL}/ja/process`,
    about: { '@id': 'https://zoellife.com/#brand' },
    keywords:
      '沈香農場, ベトナム沈香, ハティン 沈香, 沈香 生産工程, HACCP, GMP, CITES, Aquilaria agallocha Roxburgh',
  };

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <JsonLd data={howToJsonLd} />
      <JsonLd data={videoJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {/* HERO */}
      <section className={`${styles.hero} orn-grain orn-grain--faint`} style={{ paddingBottom: '40px' }}>
        {hero.heroImage && (
          <Image
            src={hero.heroImage}
            alt="大羅天 沈香 生産工程 メインイメージ"
            fill
            sizes="100vw"
            priority
            style={{ objectFit: 'cover', objectPosition: 'center', opacity: 0.7 }}
          />
        )}
        <div
          className="orn-plume"
          aria-hidden
          style={{ right: '4%', bottom: '-60px', opacity: 0.45, zIndex: 1 }}
        />
        <div
          className="orn-plume"
          aria-hidden
          style={{ left: '8%', bottom: '-120px', opacity: 0.22, transform: 'scaleX(-1)', width: 240, height: 320, zIndex: 1 }}
        />
        <div className={styles.wrap}>
          <div className={styles.kicker}>{hero.kicker}</div>
          <div className={styles.heroMain}>
            <div>
              <h1>
                {hero.titleLine1}
                <br />
                <em>{hero.titleEmphasis}</em>
              </h1>
              <div
                style={{
                  fontFamily: "var(--font-mono), ui-monospace, monospace",
                  fontSize: '0.72rem',
                  letterSpacing: '0.28em',
                  textTransform: 'uppercase',
                  color: 'var(--accent-soft)',
                  marginTop: 18,
                  maxWidth: 420,
                }}
              >
                {hero.latLabel}
              </div>
            </div>
            <p className={styles.lede}>{hero.lede}</p>
          </div>
        </div>
      </section>

      {/* CHAPTERS */}
      {chapters.map((ch, i) => (
        <section
          key={ch.num}
          className={styles.chapter}
          data-alt={i % 2 === 1 ? '1' : undefined}
        >
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>{ch.num}</div>
                <div className={styles.chapterTag}>{ch.tag}</div>
                {ch.stats && ch.stats.length > 0 && (
                  <div style={{ display: 'flex', gap: 14, marginTop: 28, flexWrap: 'wrap' }}>
                    {ch.stats.map((s) => (
                      <div
                        key={s.label}
                        style={{
                          border: '1px solid rgba(212,168,67,0.35)',
                          padding: '10px 14px',
                          minWidth: 70,
                          textAlign: 'center',
                        }}
                      >
                        <b
                          style={{
                            display: 'block',
                            fontFamily: "var(--font-serif), serif",
                            fontSize: '1.6rem',
                            fontWeight: 400,
                            color: 'var(--accent)',
                            lineHeight: 1,
                          }}
                        >
                          {s.value}
                        </b>
                        <span
                          style={{
                            fontFamily: "var(--font-mono), ui-monospace, monospace",
                            fontSize: '0.6rem',
                            letterSpacing: '0.22em',
                            textTransform: 'uppercase',
                            color: 'rgba(255,255,255,0.5)',
                            marginTop: 4,
                            display: 'inline-block',
                          }}
                        >
                          {s.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.chapterBody}>
                <h2>{ch.title}</h2>
                <p>{ch.body}</p>
                {ch.imageSrc && (
                  <figure style={{ margin: '32px 0 0' }}>
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16/9',
                        overflow: 'hidden',
                        background: '#1a1d29',
                        border: '1px solid rgba(212,168,67,0.18)',
                      }}
                    >
                      <Image
                        src={ch.imageSrc}
                        alt={ch.imageAlt ?? `${ch.title} — 沈香 生産工程 ${ch.num}`}
                        fill
                        sizes="(max-width: 900px) 100vw, 720px"
                        style={{ objectFit: 'cover' }}
                      />
                    </div>
                    {ch.imageCaption && (
                      <figcaption
                        style={{
                          marginTop: 12,
                          fontFamily: "var(--font-mono), ui-monospace, monospace",
                          fontSize: '0.62rem',
                          letterSpacing: '0.22em',
                          color: 'rgba(255,255,255,0.5)',
                          textTransform: 'uppercase',
                        }}
                      >
                        {ch.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* PRODUCTION VIDEOS */}
      <section className={styles.chapter} data-alt="1">
        <div className={styles.wrap}>
          <div className={styles.chapterGrid}>
            <div>
              <div className={styles.chapterNum}>{videos.num}</div>
              <div className={styles.chapterTag}>{videos.tag}</div>
            </div>
            <div className={styles.chapterBody}>
              <h2>{videos.title}</h2>
              <p>{videos.body}</p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: 20,
                  marginTop: 30,
                }}
              >
                {videos.items.map((v) => (
                  <figure key={v.id} style={{ margin: 0 }}>
                    <div
                      style={{
                        position: 'relative',
                        aspectRatio: '16/9',
                        overflow: 'hidden',
                        background: '#1a1d29',
                        border: '1px solid rgba(212,168,67,0.18)',
                      }}
                    >
                      <iframe
                        src={`https://drive.google.com/file/d/${v.id}/preview`}
                        title={v.title}
                        allow="autoplay"
                        allowFullScreen
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                      />
                    </div>
                    <figcaption
                      style={{
                        marginTop: 10,
                        fontSize: '0.85rem',
                        color: 'rgba(255,255,255,0.72)',
                        lineHeight: 1.6,
                      }}
                    >
                      {v.title}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CERTIFICATIONS */}
      <section className={styles.chapter}>
        <div className={styles.wrap}>
          <div className={styles.chapterGrid}>
            <div>
              <div className={styles.chapterNum}>{certs.num}</div>
              <div className={styles.chapterTag}>{certs.tag}</div>
            </div>
            <div className={styles.chapterBody}>
              <h2>{certs.title}</h2>
              <p>{certs.body}</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 20,
                  marginTop: 30,
                }}
              >
                {certs.sections.map((section) => (
                  <div
                    key={section.title}
                    style={{
                      border: '1px solid rgba(212,168,67,0.25)',
                      padding: '20px 18px',
                      background: 'rgba(255,255,255,0.02)',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "var(--font-mono), ui-monospace, monospace",
                        fontSize: '0.6rem',
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase',
                        color: 'var(--accent)',
                        marginBottom: 12,
                      }}
                    >
                      {section.title}
                    </div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
                      {section.items.map((item) => (
                        <li
                          key={item}
                          style={{
                            fontSize: '0.92rem',
                            color: 'rgba(255,255,255,0.82)',
                            lineHeight: 1.5,
                          }}
                        >
                          · {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 14,
                  marginTop: 28,
                }}
              >
                {certs.images.map((src, idx) => (
                  <div
                    key={src}
                    style={{
                      position: 'relative',
                      aspectRatio: '3/4',
                      overflow: 'hidden',
                      background: '#1a1d29',
                      border: '1px solid rgba(212,168,67,0.18)',
                    }}
                  >
                    <Image
                      src={src}
                      alt={`認証書類 ${idx + 1}`}
                      fill
                      sizes="(max-width: 900px) 50vw, 240px"
                      style={{ objectFit: 'cover' }}
                    />
                  </div>
                ))}
              </div>

              {certs.extraSection && certs.extraSection.images.length > 0 && (
                <div style={{ marginTop: 56 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: 14,
                    }}
                  >
                    {certs.extraSection.images.map((src, idx) => (
                      <div
                        key={src}
                        style={{
                          position: 'relative',
                          aspectRatio: '4/5',
                          overflow: 'hidden',
                          background: '#1a1d29',
                          border: '1px solid rgba(212,168,67,0.18)',
                        }}
                      >
                        <Image
                          src={src}
                          alt={`大羅天 沈香 追加認証書類 ${idx + 1}`}
                          fill
                          sizes="(max-width: 900px) 50vw, 280px"
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <TopicLinks
        title="ベトナム沈香をもっと知る"
        links={[
          { href: jaHref('/vietnam-agarwood'), label: 'ベトナム沈香', desc: '千年の文献が記す沈香の主産地、ベトナム' },
          { href: jaHref('/agarwood-oil'), label: '沈香オイル', desc: 'ドンナイ直営工場の72時間蒸留工程' },
          { href: jaHref('/about-agarwood'), label: '沈香とは？', desc: '学名・形成過程・文献で見る沈香' },
          { href: jaHref('/showroom'), label: '大羅天 ショールーム', desc: 'ベトナム・ドンナイの沈香直営ショールーム' },
        ]}
      />
    </>
  );
}
