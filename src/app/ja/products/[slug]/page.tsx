import { withHreflang } from '@/lib/ja/alternates';
import Image from 'next/image';
import ClickStat from '@/components/analytics/ClickStat';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { readJaList, readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import { jaCategoryLabel } from '@/components/layout/ja/ja-labels';
import {
  buildProductOffers,
  pickRelatedProducts,
  productOfferPrice,
  productSchemaDescription,
  productSchemaManufacturer,
} from '@/lib/seo/product-meta';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth';
import type { Product } from '@/data/products';
import type { ProductGuide } from '@/data/productGuides';
import { SMARTSTORE_PRODUCT_URL } from '@/data/store';
import JsonLd from '@/components/ui/JsonLd';
import { canonicalProductSlug, isSameProductSlug } from '@/lib/product-slugs';
import VariantSelector from '../_components/VariantSelector';
import ImageGallery from '../_components/ImageGallery';
import {
  JA_LOCALE,
  JA_SITE_NAME,
  JA_SITE_URL,
  LABEL_COUNTRY,
  LABEL_MAKER,
  LABEL_NET,
  SITE_URL,
  formatJaPrice,
  guideFieldAny,
  isCategoryEn,
  jaImageObject,
  jaProductNameWithLabel,
  jaProductSeoDescription,
  jaProductSeoTitle,
  jaSpecLabel,
} from '../_lib/ja-commerce';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import ViewBar from '../../_components/ViewBar';
import { viewBarsByKey } from '../../_components/view-metrics';
import styles from '@/app/products/[slug]/page.module.css';

export const dynamic = 'force-dynamic';

// 인증·시험 식별 정보 블록을 싣는 제품 — 포장 표시사항까지 실린 대표 제품(캡슐)만.
const CERT_BLOCK_SLUG = 'daeracheon-cham-agarwood-oil-capsule';

interface BrandCertifications {
  tag?: string;
  title?: string;
  subtitle?: string;
  sections?: { title: string; items: string[] }[];
}

export async function generateStaticParams() {
  const products = await readJaList<Product>('products');
  return products.filter((p) => p.published !== false).map((p) => ({ slug: canonicalProductSlug(p.slug) }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const [products, categories, guides] = await Promise.all([
    readJaList<Product>('products'),
    readJaList<{ id: string; label: string }>('productCategories'),
    readJaList<ProductGuide>('product-guides'),
  ]);
  const product = products.find((p) => isSameProductSlug(p.slug, slug));
  if (!product) return { title: { absolute: '製品詳細 | ZOEL LIFE' } };
  const url = `${JA_SITE_URL}/products/${canonicalProductSlug(product.slug)}`;
  const categoryLabel = categories.find((c) => c.id === product.category)?.label;
  const guide = guides.find((g) => isSameProductSlug(g.slug, product.slug));
  const title = jaProductSeoTitle(product);
  const description = jaProductSeoDescription(product, categoryLabel, {
    countryOfManufacture: guideFieldAny(guide, LABEL_COUNTRY),
    netContent: guideFieldAny(guide, LABEL_NET),
  });
  return {
    title: { absolute: title },
    description,
    alternates: withHreflang(url),
    openGraph: {
      type: 'website',
      url,
      siteName: JA_SITE_NAME,
      locale: JA_LOCALE,
      title,
      description,
      images: product.image
        ? [{ url: product.image, alt: jaProductNameWithLabel(product.name, categoryLabel) }]
        : [],
    },
    twitter: {
      card: product.image ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(product.image ? { images: [product.image] } : {}),
    },
  };
}

export default async function JaProductDetailPage(
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const [products, guides, categories, pageMetrics] = await Promise.all([
    readJaList<Product>('products'),
    readJaList<ProductGuide>('product-guides'),
    readJaList<{ id: string; label: string }>('productCategories'),
    getJaPageMetrics(),
  ]);
  const product = products.find((p) => isSameProductSlug(p.slug, slug));
  if (!product) notFound();
  const pageSlug = canonicalProductSlug(product.slug);

  // 비공개 제품은 관리자 세션이 있을 때만 접근 허용 (원본과 동일).
  if (product.published === false) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const session = await verifySessionToken(token);
    if (!session) notFound();
  }

  const related = pickRelatedProducts(products, product, 3);
  // 관련 제품 카드의 조회수 바 — 비율은 이 카드들 안의 최대 30일 조회수 기준 (GA4 없으면 undefined).
  const relatedBars = viewBarsByKey(
    related.map((p) => [p.id, jaHref(`/products/${canonicalProductSlug(p.slug)}`)] as const),
    pageMetrics,
  );
  const specEntries = Object.entries(product.specs ?? {});

  const guide = guides.find((g) => isSameProductSlug(g.slug, product.slug));
  const countryOfOrigin = guideFieldAny(guide, LABEL_COUNTRY);
  const manufacturer = productSchemaManufacturer(guideFieldAny(guide, LABEL_MAKER));
  const categoryLabel = categories.find((c) => c.id === product.category)?.label;

  const certs = isSameProductSlug(product.slug, CERT_BLOCK_SLUG)
    ? (await readJaSingle<{ brandStory?: { certificationsTab?: BrandCertifications } }>('pages'))
        ?.brandStory?.certificationsTab
    : undefined;
  const certSections = (certs?.sections ?? []).filter((sec) => sec.title && sec.items?.length > 0);

  // 검색어 주제 페이지로 가는 내부 링크 — 제품 카테고리에 맞는 정보 랜딩을 맨 앞에.
  const topicLinks = [
    ...(isCategoryEn(product, 'Essential Oil')
      ? [{ href: '/agarwood-oil', label: '沈香オイルの選び方', desc: '72時間蒸留の工程と、良質な沈香オイルの基準' }]
      : []),
    ...(isCategoryEn(product, 'Pill')
      ? [{ href: '/agarwood-hwan', label: '沈香丸・沈香丹の選び方', desc: 'ラベルで沈香の含有量を確認する方法とお召し上がり方' }]
      : []),
    ...(isCategoryEn(product, 'Tea') || isSameProductSlug(product.slug, 'agarwood-stick-100g')
      ? [{ href: '/agarwood-tea', label: '沈香茶の淹れ方', desc: '製品ごとの淹れ方と選ぶときの確認ポイント' }]
      : []),
    { href: '/vietnam-agarwood', label: 'ベトナムの沈香', desc: '古文献が記す沈香の主産地と5つの直営農場' },
    { href: '/about-agarwood#tab-1', label: '本物の沈香の見分け方', desc: '学名・産地・証明書類で確かめる方法' },
    { href: '/about-agarwood', label: '沈香とは？', desc: '学名・形成過程・文献から見る沈香' },
  ];

  const offerPrice = productOfferPrice(product);
  const hasPrice = offerPrice !== null;
  const offers = buildProductOffers(product, {
    url: `${JA_SITE_URL}/products/${pageSlug}`,
    sellerId: `${SITE_URL}/#organization`,
  });
  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${JA_SITE_URL}/products/${pageSlug}#product`,
    name: product.name,
    ...(product.nameEn ? { alternateName: product.nameEn } : {}),
    description: productSchemaDescription(product),
    sku: product.id,
    productID: product.id,
    inLanguage: 'ja-JP',
    image: (product.gallery?.length ? product.gallery : product.image ? [product.image] : []).map(
      (url) => jaImageObject({ url, name: product.name, caption: product.name })
    ),
    brand: { '@id': `${SITE_URL}/#brand` },
    ...(manufacturer ? { manufacturer } : {}),
    category: categoryLabel || product.categoryEn,
    ...(countryOfOrigin ? { countryOfOrigin: { '@type': 'Country', name: countryOfOrigin } } : {}),
    isPartOf: { '@id': `${SITE_URL}/#website` },
    ...(offers ? { offers } : {}),
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: JA_SITE_URL },
      { '@type': 'ListItem', position: 2, name: '製品紹介', item: `${JA_SITE_URL}/products` },
      { '@type': 'ListItem', position: 3, name: product.name, item: `${JA_SITE_URL}/products/${pageSlug}` },
    ],
  };

  return (
    <main className={styles.page}>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <div className={styles.wrap}>
        {/* Crumb */}
        <nav className={styles.crumb} aria-label="パンくずリスト">
          <Link href={jaHref('/')}>ホーム</Link>
          <span className={styles.crumbSep}>/</span>
          <Link href={jaHref('/products')}>製品紹介</Link>
          <span className={styles.crumbSep}>/</span>
          <b>{product.name}</b>
        </nav>

        {/* Above the fold */}
        <div className={styles.main}>
          <div className={styles.galleryWrap}>
            <ImageGallery
              primary={product.image}
              gallery={product.gallery}
              alt={product.name}
              categoryLabel={categoryLabel}
              badge={product.badge}
              outOfStock={!product.inStock}
              trackKey={`ja:product:${product.slug}`}
            />
          </div>

          <div>
            <div className={styles.cat}>{jaCategoryLabel(product.category, categoryLabel || product.categoryEn)}</div>
            <h1 className={styles.title}>{product.name}</h1>
            {product.nameEn && <p className={styles.titleSub}>{product.nameEn}</p>}
            <div className={styles.divider} />
            <p className={styles.desc}>{product.description}</p>

            {product.features && product.features.length > 0 && (
              <>
                <div className={styles.featuresHead}>製品の特長</div>
                <ul className={styles.features}>
                  {product.features.map((feature, i) => (
                    <li key={i}>{feature}</li>
                  ))}
                </ul>
              </>
            )}

            {product.inStock ? (
              <VariantSelector
                variants={product.variants ?? []}
                basePrice={product.price}
                basePriceDisplay={product.priceDisplay}
                baseOriginalPrice={product.originalPrice}
                baseDiscountRate={product.discountRate}
              />
            ) : (
              <div className={styles.notice}>
                {hasPrice && (
                  <div className={styles.noticePrice}>{formatJaPrice(offerPrice!)}</div>
                )}
                {hasPrice
                  ? '現在、在庫がございません。在庫・ご注文についてはお問い合わせください。'
                  : '価格・在庫についてはお問い合わせください。'}
              </div>
            )}

            <div className={styles.ctas}>
              {/* 구매 진입 — 한국어판과 같은 스마트스토어 주소로 직행 */}
              <a
                href={SMARTSTORE_PRODUCT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnNaver}
              >
                購入する（NAVERスマートストア）→
              </a>
              {guide && (
                <Link href={jaHref(`/guide#${pageSlug}`)} className={styles.btnOutline}>
                  📖 お召し上がり方・お取り扱い方法
                </Link>
              )}
              <Link href={jaHref('/home-shopping')} className={styles.btnOutline}>
                テレビショッピング放送を見る
              </Link>
            </div>
          </div>
        </div>

        {/* Specs */}
        {specEntries.length > 0 && (
          <section className={styles.specs}>
            <div className={styles.specsHead}>Specs · 製品情報</div>
            <h2>
              製品<em>情報</em>
            </h2>
            <div className={styles.specsGrid}>
              {specEntries.map(([key, value]) => (
                <div key={key} className={styles.specRow}>
                  <div className={styles.specKey}>{jaSpecLabel(key)}</div>
                  <div className={styles.specVal}>{String(value)}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 섭취·보관 안내 — 포장 표시사항(제품상세) */}
        {guide && guide.sections.length > 0 && (
          <section className={styles.guide} aria-labelledby="product-guide-title">
            <div className={styles.specsHead}>Guide · お召し上がり方・保管方法</div>
            <h2 id="product-guide-title">
              {product.name} <em>お召し上がり方・保管方法</em>
            </h2>
            {guide.tagline && <p className={styles.guideTagline}>{guide.tagline}</p>}
            <div className={styles.guideGrid}>
              {guide.sections.map((sec) => (
                <div key={sec.title} className={styles.guideCard}>
                  <h3 className={styles.guideTitle}>{sec.title}</h3>
                  <ul className={styles.guideList}>
                    {sec.body.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={styles.guideNote}>
              パッケージの食品表示（韓国語表記）を翻訳して掲載しています。大きな文字でご覧になるには、こちらへ。{' '}
              <Link href={jaHref(`/guide#${pageSlug}`)}>お召し上がり方ガイド</Link>
            </p>
          </section>
        )}

        {/* 인증·시험 — /brand-story 인증 탭의 제목·요약·항목 그대로 */}
        {certs?.title && certSections.length > 0 && (
          <section className={styles.guide} aria-labelledby="product-certs-title">
            {certs.tag && <div className={styles.specsHead}>{certs.tag}</div>}
            <h2 id="product-certs-title">{certs.title}</h2>
            {certs.subtitle && <p className={styles.guideTagline}>{certs.subtitle}</p>}
            <div className={styles.guideGrid}>
              {certSections.map((sec) => (
                <div key={sec.title} className={styles.guideCard}>
                  <h3 className={styles.guideTitle}>{sec.title}</h3>
                  <ul className={styles.guideList}>
                    {sec.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={styles.guideNote}>
              詳しくはこちら：<Link href={jaHref('/brand-story#tab-1')}>ブランドストーリー</Link>
            </p>
          </section>
        )}

        {/* 함께 읽어보세요 — 주제 허브 내부 링크 */}
        <section className={styles.topics} aria-labelledby="product-topics-title">
          <h2 id="product-topics-title">
            あわせて<em>読みたい</em>
          </h2>
          <ul className={styles.topicGrid}>
            {topicLinks.map((t) => (
              <li key={t.href}>
                <Link href={jaHref(t.href)} className={styles.topicCard}>
                  <span className={styles.topicLabel}>{t.label} →</span>
                  <span className={styles.topicDesc}>{t.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section className={styles.related}>
            <h2>
              関連<em>製品</em>
            </h2>
            <div className={styles.relatedGrid}>
              {related.map((p) => (
                <Link key={p.id} href={jaHref(`/products/${canonicalProductSlug(p.slug)}`)} className={styles.relatedCard} data-track-id={`ja:product-related:${p.slug}`}>
                  <div className={styles.relatedImg}>
                    {p.image && (
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        sizes="(max-width: 1024px) 50vw, 33vw"
                      />
                    )}
                  </div>
                  {relatedBars?.[p.id] && <ViewBar {...relatedBars[p.id]} />}
                  <div className={styles.relatedBody}>
                    <div className={styles.relatedCat}>{jaCategoryLabel(p.category, categories.find((c) => c.id === p.category)?.label)}</div>
                    <div className={styles.relatedTitle}>{p.name}</div>
                    <ClickStat id={`ja:product-related:${p.slug}`} />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
