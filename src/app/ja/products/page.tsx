import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { readJaList, readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { getJaPageMetrics, normalizeGaPath, type JaPageMetric } from '@/lib/ja/page-metrics';
import type { Product } from '@/data/products';
import JsonLd from '@/components/ui/JsonLd';
import TopicLinks from '@/components/seo/TopicLinks';
import ProductsPageClient from './_components/ProductsPageClient';
import { JA_LOCALE, JA_SITE_NAME, JA_SITE_URL, SITE_URL } from './_lib/ja-commerce';

export const dynamic = 'force-dynamic';

const OG_IMAGE =
  'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/products/cham-oil-capsule-2026-05/01-1i2ZoP2rT3PhgGMtyTXA8A8D6bh7AJPTk.jpg';

export const metadata: Metadata = {
  title: { absolute: '沈香製品 — 沈香オイル・沈香丹・沈香水・沈香茶 | 大羅天「眞」沈香' },
  description:
    '大羅天「眞」沈香オイル・沈香丸・沈香水・沈香茶・沈香スティック・沈香線香・念珠の全ラインアップ。25年以上熟成させたAquilaria agallocha Roxburghの正規品で、ロット番号から農場・加工・検査の履歴を確認できます。',
  keywords: [
    '大羅天 製品', 'ZOEL LIFE 製品', '大羅天 沈香 ラインアップ',
    '沈香オイル', '「眞」沈香オイルカプセル', '沈香カプセル',
    '沈香丸', '沈香丹', '沈香エキス',
    '沈香水', '沈香茶', '沈香スティック', '沈香線香', '沈香 念珠',
    '沈香 ギフトセット',
    '25年熟成 沈香', 'ベトナム 直営農場 沈香', '正規品 沈香',
    'Aquilaria agallocha Roxburgh',
  ],
  alternates: withHreflang(`${JA_SITE_URL}/products`),
  openGraph: {
    type: 'website',
    title: '製品紹介 — 大羅天 沈香製品ラインアップ',
    description: '沈香オイル・沈香丸・沈香水・沈香茶・沈香スティック・沈香線香・念珠 — 25年熟成の沈香製品全ラインアップ。',
    url: `${JA_SITE_URL}/products`,
    siteName: JA_SITE_NAME,
    locale: JA_LOCALE,
    images: [{
      url: OG_IMAGE,
      alt: '大羅天「眞」沈香オイルカプセル — 25年熟成 Aquilaria agallocha Roxburgh 正規品',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '製品紹介 — 大羅天 沈香製品',
    description: '25年熟成 Aquilaria agallocha Roxburgh 正規品ラインアップ。',
    images: [OG_IMAGE],
  },
};

interface ProductCategory {
  id: string;
  label: string;
  labelEn: string;
}

interface ProductsHero {
  kicker: string;
  titleLine1: string;
  titleEmphasis: string;
  lede: string;
  heroImage?: string;
}

const DEFAULT_PRODUCTS_HERO: ProductsHero = {
  kicker: '製品紹介 · Products',
  titleLine1: '数十年にわたる熟成の時を',
  titleEmphasis: '閉じ込めた、気品ある製品',
  lede: 'ベトナムの直営農場で25年にわたり研究してきた沈香を、伝統製法と現代科学で仕上げたラインアップです。すべての製品について、ロット番号から農場・加工・検査の履歴をご確認いただけます。',
};

export default async function JaProductsPage() {
  const [dbProducts, dbCategories, pagesData, pageMetrics] = await Promise.all([
    readJaList<Product>('products'),
    readJaList<ProductCategory>('productCategories'),
    readJaSingle<{ products?: { hero?: ProductsHero } }>('pages'),
    getJaPageMetrics(),
  ]);
  const productsHero: ProductsHero = { ...DEFAULT_PRODUCTS_HERO, ...pagesData?.products?.hero };

  // 공개 목록은 published === false 인 제품 제외.
  const products = dbProducts.filter((p) => p.published !== false);

  // slug 별 지표(평범한 객체). 비율은 클라이언트가 현재 걸러진 목록 기준으로 계산한다.
  const viewMetrics: Record<string, JaPageMetric> | undefined = pageMetrics
    ? Object.fromEntries(
        products.map((p) => [
          p.slug,
          pageMetrics[normalizeGaPath(jaHref(`/products/${p.slug}`))] ?? { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 },
        ]),
      )
    : undefined;

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${JA_SITE_URL}/products#page`,
    name: '製品紹介 — 大羅天 沈香製品ラインアップ',
    url: `${JA_SITE_URL}/products`,
    description: '大羅天「眞」沈香オイル・沈香丸・沈香水・沈香茶・沈香スティック・沈香線香・念珠の全ラインアップ。',
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#brand` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 20).map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${JA_SITE_URL}/products/${p.slug}`,
        ...(p.image && URL.canParse(p.image, SITE_URL) ? { image: new URL(p.image, SITE_URL).toString() } : {}),
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: JA_SITE_URL },
      { '@type': 'ListItem', position: 2, name: '製品紹介', item: `${JA_SITE_URL}/products` },
    ],
  };

  const productCategories: ProductCategory[] = [
    { id: 'all', label: 'すべて', labelEn: 'All' },
    ...dbCategories.filter((c) => c.id !== 'all'),
  ];

  return (
    <>
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ProductsPageClient
        products={products}
        productCategories={productCategories}
        hero={productsHero}
        viewMetrics={viewMetrics}
      />
      <TopicLinks
        title="沈香製品を選ぶ前に、ぜひお読みください"
        links={[
          { href: '/agarwood-oil', label: '沈香オイルの選び方', desc: '学名・原産地・樹齢・含有量で見る良質な沈香オイル' },
          { href: '/agarwood-hwan', label: '沈香丸・沈香丹の選び方', desc: 'ラベルで沈香の含有量を確認する方法とお召し上がり方' },
          { href: '/agarwood-tea', label: '沈香茶の淹れ方', desc: '製品ごとの淹れ方と選ぶときの確認ポイント' },
          { href: '/vietnam-agarwood', label: 'ベトナムの沈香', desc: '古文献が記す沈香の主産地と5つの直営農場' },
          { href: '/about-agarwood#tab-1', label: '本物の沈香の見分け方', desc: '学名・産地・証明書類で確かめる3つの方法' },
          { href: '/guide', label: 'お召し上がり方・保管ガイド', desc: '製品ごとのお召し上がり方と注意事項' },
        ].map((l) => ({ ...l, href: jaHref(l.href) }))}
      />
    </>
  );
}
