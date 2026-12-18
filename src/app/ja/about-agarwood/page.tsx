import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import JsonLd from '@/components/ui/JsonLd';
import FaqSection from '@/components/seo/FaqSection';
import TopicLinks, { type TopicLink } from '@/components/seo/TopicLinks';
import { faqPageNode, type FaqEntry } from '@/lib/seo/home-faq';
import { imageObjectJa } from '@/app/ja/blog/_lib/blog-ja';
import { isStoredImageUrl } from '@/lib/blog/image-alt';
import { pageDateModified } from '@/lib/seo/sitemap-pages';
import { readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import type { AboutAgarwoodData, SolutionCta } from '@/app/about-agarwood/page';
import AboutAgarwoodClient from './AboutAgarwoodClient';
import FurtherReading from './_components/FurtherReading';
import { readJaFurtherReading } from './_components/further-reading';
import { viewBarsByKey } from '../_components/view-metrics';

// 일본어판 /ja/about-agarwood — 한국어 /about-agarwood 의 번역 사본.
// 콘텐츠는 번역된 정적 스냅샷(src/content/ja/pages.json)에서 읽는다.

const TITLE = '沈香とは？ 効能・学名・産地を総まとめ';

export const metadata: Metadata = {
  // 루트 layout 의 title.template 은 한국어 접미사라 absolute 로 일본어 브랜드명을 직접 붙인다.
  title: { absolute: `${TITLE} | 大羅天「眞」沈香` },
  description:
    '韓国食品医薬品安全処（MFDS）の告示に学名が記載されている沈香（Aquilaria agallocha Roxburgh）の定義・形成過程・効能・本物の見分け方・文献・論文・メディア掲載を1ページにまとめました。数十年の歳月をかけて生まれる、世界三大香の一つ、沈香をご紹介します。',
  keywords: [
    '沈香', 'Agarwood', 'Aquilaria agallocha Roxburgh', 'アクイラリア・アガロチャ・ロクスバーグ',
    '沈香とは', '沈香 定義', '沈香 学名', '沈香 等級', '沈香 種類',
    '沈香 形成過程', '沈香 樹脂', '沈香 香り', '世界三大香',
    '沈香 効能', '沈香 効果', '沈香 副作用', '沈香 飲み方',
    'アガロスピロール', '沈香 リラックス', '沈香 滋養強壮',
    'MFDS 沈香', '大韓民国薬典外韓薬 沈香', '韓国韓医学研究院 沈香',
    '東医宝鑑 沈香', '本草綱目 沈香', '郷薬集成方 沈香',
    '大羅天', 'ZOEL LIFE',
  ],
  alternates: withHreflang('https://zoellife.com/ja/about-agarwood'),
  openGraph: {
    type: 'article',
    title: TITLE,
    description: '学名・定義・効能・文献・論文・メディア掲載まで、本物の沈香を知るためのすべて。',
    url: 'https://zoellife.com/ja/about-agarwood',
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    images: [{
      url: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/agarwood-definition.png',
      alt: '沈香の物語 — MFDS告示の学名 Aquilaria agallocha Roxburgh の定義・効能・文献',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: '韓国食品医薬品安全処（MFDS）の告示に学名が記載されている沈香の定義・形成・効能・文献・論文の総合ガイド。',
    images: ['https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/agarwood-definition.png'],
  },
};

const SITE_URL = 'https://zoellife.com';
const PAGE_URL = `${SITE_URL}/ja/about-agarwood`;

const ARTICLE_FALLBACK_IMAGE = `${SITE_URL}/opengraph-image.jpg`;

function articleImage(heroImage: string | undefined) {
  const url = heroImage?.trim();
  if (!url || !isStoredImageUrl(url)) return ARTICLE_FALLBACK_IMAGE;
  return imageObjectJa({ url, caption: '沈香の物語 — MFDS告示の学名 Aquilaria agallocha Roxburgh' });
}

const articleJsonLdBase = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  '@id': `${PAGE_URL}#article`,
  headline: TITLE,
  description: 'MFDS告示に公式登録された沈香の定義、効能、文献、論文を網羅したガイドです。',
  inLanguage: 'ja-JP',
  isPartOf: { '@id': `${SITE_URL}/#website` },
  mainEntityOfPage: PAGE_URL,
  about: { '@type': 'Thing', name: '沈香', alternateName: ['Agarwood', 'Aquilaria agallocha Roxburgh'] },
  author: { '@id': `${SITE_URL}/#organization` },
  publisher: { '@id': `${SITE_URL}/#organization` },
  datePublished: '2026-01-07',
  dateModified: '2026-04-17',
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
    { '@type': 'ListItem', position: 2, name: '沈香の物語', item: PAGE_URL },
  ],
};

// 화면 하단 FAQ 와 FAQPage 구조화 데이터의 단일 원천 (한국어판 ABOUT_FAQ 번역).
const ABOUT_FAQ: FaqEntry[] = [
  {
    q: '沈香とは何ですか？',
    a: '沈香とは、ジンチョウゲ科アクイラリア属（Aquilaria）の樹木が傷やカビの感染から身を守るために分泌した樹脂が、数十年かけて内部に蓄積し、固まった部分の木材を指します。「大韓民国薬典外韓薬（生薬）規格集」では「沈香樹の樹脂が沈着した樹幹材」と定義されています。',
  },
  {
    q: '沈香はどのようにして生まれるのですか？',
    a: '虫害や強風、落雷などで沈香樹に傷ができ、その部分からカビが侵入すると、木はみずからを守るために樹脂を分泌します。この樹脂が数十年をかけて蓄積・熟成し、沈香となります。',
  },
  {
    q: '韓国の公定書には、沈香の学名がどのように記載されていますか？',
    a: '「大韓民国薬典外韓薬（生薬）規格集」に登録されている沈香は Aquilaria agallocha Roxburgh（AAR）です。また韓国食品医薬品安全処（MFDS）の食品公典には、AAR と Aquilaria malaccensis Lam. が食用原料として登録されています。',
  },
  {
    q: '沈香の主な産地はどこですか？',
    a: '『交州異物志』『南方草木状』など沈香を記した古い文献は、その産地を交州・交趾、すなわち現在のベトナムと記しています。『宋史』『元史』『香乗』など歴代の記録にも、占城・安南といったベトナムの地域が繰り返し登場します。',
  },
  {
    q: '本物の沈香はどのように見分けるのですか？',
    a: '学名・品種（Aquilaria agallocha Roxburgh）、原産地、証明書類の3点で確認します。原産地証明書、CITESに基づく許可書・証明書、正式な輸入書類、遺伝子検査の結果を公開しているかどうかをご確認ください。',
  },
  {
    q: '沈香の代表的な効能は何ですか？',
    a: '『東医宝鑑』などの韓医学文献は、沈香について、気の上逆を鎮め、体の内側を温め、心を落ち着かせる生薬と記しています。現代の研究では、沈香の芳香成分（アガロスピロールなど）やその生理活性について、主に試験管内試験や動物実験が行われていますが、ヒトを対象とした臨床的な根拠はまだ限られています。',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  ...faqPageNode(`${PAGE_URL}#faq`, ABOUT_FAQ, {
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#brand` },
  }),
};

const TOPIC_LINKS: TopicLink[] = [
  { href: '/vietnam-agarwood', label: 'ベトナムの沈香', desc: '千年の文献が記した沈香の主産地と5つの直営農場' },
  { href: '/agarwood-oil', label: '沈香オイル', desc: '72時間の蒸留でつくる沈香オイル、選び方と使い方' },
  { href: '/agarwood-benefits', label: '沈香の効能', desc: '伝統文献と現代研究から見る沈香、副作用・注意点まで' },
  { href: '/agarwood-hwan', label: '沈香丸（じんこうがん）・沈香丹（じんこうたん）', desc: '製品表示で沈香の含有量を確認する方法とお召し上がり方' },
  { href: '/agarwood-tea', label: '沈香茶', desc: '沈香茶の淹れ方と選び方' },
  { href: '/media', label: '沈香農場・生産工程', desc: '苗木から蒸留まで、ベトナム現地の記録' },
  { href: '/products', label: '沈香製品', desc: '沈香オイル・沈香丹・沈香水・沈香茶のラインアップ' },
].map((l) => ({ ...l, href: jaHref(l.href) }));

const FURTHER_READING_SLUGS = [
  'agarwood-sesquiterpene-guide',
  'real-agarwood-3-criteria',
  'how-to-avoid-fake-agarwood',
  'mfds-defines-agarwood-as-aquilaria-agallocha',
  'why-is-agarwood-so-expensive',
  'agarwood-and-sasang-constitution',
] as const;

const AUTHENTICITY_POST_SLUGS: readonly string[] = ['real-agarwood-3-criteria', 'how-to-avoid-fake-agarwood'];

export default async function JaAboutAgarwoodPage() {
  const [pagesData, furtherReading, pageMetrics] = await Promise.all([
    readJaSingle<{
      aboutAgarwood: AboutAgarwoodData;
      home?: { solutionCta?: SolutionCta };
      brandStory: unknown;
    }>('pages'),
    readJaFurtherReading(FURTHER_READING_SLUGS),
    getJaPageMetrics(),
  ]);
  // 조회수 바 — 비율은 목록 블록(구별법 글 링크·더 읽을거리)별로 계산한다. GA4 없으면 undefined.
  const authenticityPosts = furtherReading.filter((p) => AUTHENTICITY_POST_SLUGS.includes(p.slug));
  const authenticityBars = viewBarsByKey(
    authenticityPosts.map((p) => [p.slug, jaHref(`/blog/${p.slug}`)] as const),
    pageMetrics,
  );
  const readingBars = viewBarsByKey(
    furtherReading.map((p) => [p.slug, jaHref(`/blog/${p.slug}`)] as const),
    pageMetrics,
  );
  const rawAbout: AboutAgarwoodData | null = pagesData?.aboutAgarwood ?? null;
  // Legacy fallback — solutionCta 가 home.solutionCta 에만 있던 데이터 호환 (한국어판과 동일).
  const legacyHomeSolutionCta = pagesData?.home?.solutionCta;
  const data: AboutAgarwoodData | null = rawAbout
    ? {
        ...rawAbout,
        authenticityTab: rawAbout.authenticityTab
          ? {
              ...rawAbout.authenticityTab,
              solutionCta: rawAbout.authenticityTab.solutionCta ?? legacyHomeSolutionCta,
            }
          : rawAbout.authenticityTab,
      }
    : null;

  const articleJsonLd = {
    ...articleJsonLdBase,
    dateModified: pageDateModified(pagesData, articleJsonLdBase.dateModified, 'aboutAgarwood'),
    image: articleImage(data?.hero?.heroImage),
  };

  const verifiedPapers = (data?.papers ?? []).filter(
    (p) => p.title && p.authors && p.year && p.journal && p.link,
  );
  const scholarlyJsonLd = verifiedPapers.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '大羅天サイトで引用している沈香関連の学術論文',
    inLanguage: 'ja-JP',
    itemListElement: verifiedPapers.slice(0, 30).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'ScholarlyArticle',
        headline: p.title,
        author: { '@type': 'Person', name: p.authors! },
        datePublished: String(p.year),
        isPartOf: { '@type': 'Periodical', name: p.journal },
        url: p.link,
        sameAs: p.link,
        ...(p.citations && p.citations !== '-' ? { citation: p.citations } : {}),
      },
    })),
  } : null;

  const pressItems = (data?.mediaTab?.items ?? []).filter(
    (m) => m.title && m.outlet && m.link && m.date,
  );
  const pressJsonLd = pressItems.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${PAGE_URL}#press`,
    name: 'メディアが伝えた沈香 — 大羅天「眞」沈香の報道まとめ',
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    itemListElement: pressItems.slice(0, 50).map((m, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: m.link,
      item: {
        '@type': 'NewsArticle',
        headline: m.title,
        datePublished: toIsoDate(m.date!),
        url: m.link,
        mainEntityOfPage: m.link,
        publisher: { '@type': 'NewsMediaOrganization', name: m.outlet },
        about: { '@id': `${SITE_URL}/#brand` },
        ...(m.image ? { image: m.image } : {}),
      },
    })),
  } : null;

  return (
    <>
      <JsonLd data={articleJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {scholarlyJsonLd && <JsonLd data={scholarlyJsonLd} />}
      {pressJsonLd && <JsonLd data={pressJsonLd} />}
      <AboutAgarwoodClient
        data={data}
        definitionLead={ABOUT_FAQ[0].a}
        authenticityPosts={authenticityPosts}
        authenticityViewBars={authenticityBars}
      />
      <FaqSection title="沈香についてよくあるご質問" entries={ABOUT_FAQ} />
      <TopicLinks title="沈香をもっと深く知る" links={TOPIC_LINKS} />
      <FurtherReading posts={furtherReading} viewBars={readingBars} />
    </>
  );
}

/** 표기용 날짜('2026.05.16' 등) → ISO 8601(YYYY-MM-DD). 한국어판 toIsoDate 와 동일 규칙. */
function toIsoDate(raw: string): string {
  const m = raw.trim().match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!m) return raw.trim();
  const [, y, mo, d] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}
