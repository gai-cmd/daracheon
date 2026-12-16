import { withHreflang } from '@/lib/ja/alternates';
import Link from 'next/link';
import type { Metadata } from 'next';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import JsonLd from '@/components/ui/JsonLd';
import { readJaList, readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import type { Review } from '@/data/reviews';
import { publicReviews } from '@/lib/reviews-public';
import { JA_LOCALE, JA_SITE_NAME, JA_SITE_URL, SITE_URL } from '../products/_lib/ja-commerce';
import ReviewFormModal from './_components/ReviewFormModal';

export const dynamic = 'force-dynamic';

const TITLE = 'お客様の声・レビュー — 大羅天 沈香 ご愛用者の体験談';
const DESC = 'ブログに投稿された大羅天「眞」沈香オイルカプセルのレビューと原文リンク。';

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | 大羅天「眞」沈香` },
  description:
    'ブログに投稿された大羅天「眞」沈香オイルカプセルのレビューをまとめました。各レビューには原文へのリンクを掲載しています。',
  keywords: [
    '沈香 口コミ', '沈香 レビュー', '沈香 体験談',
    '大羅天 口コミ', '大羅天 レビュー', 'ZOEL LIFE 口コミ',
    '沈香オイル 口コミ', '沈香カプセル 口コミ', '沈香丸 口コミ',
    '沈香丹 口コミ', '沈香線香 口コミ', '沈香水 口コミ', '沈香茶 口コミ',
  ],
  alternates: withHreflang(`${JA_SITE_URL}/reviews`),
  openGraph: {
    type: 'website',
    url: `${JA_SITE_URL}/reviews`,
    siteName: JA_SITE_NAME,
    locale: JA_LOCALE,
    title: TITLE,
    description: DESC,
    images: ['/opengraph-image.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESC,
    images: ['/twitter-image.jpg'],
  },
};

interface ReviewsHero {
  kicker: string;
  titleKr: string;
  lede: string;
}

const DEFAULT_REVIEWS_HERO: ReviewsHero = {
  kicker: 'TESTIMONIALS',
  titleKr: 'お客様の声',
  lede: 'ZOEL LIFEの沈香をお試しいただいたお客様の声をご紹介します。',
};

export default async function JaReviewsPage() {
  // 공개 페이지: 원문 주소가 있는 후기만, 원문 링크와 함께 보여 준다(한국어판과 동일 규칙).
  const reviews = publicReviews(await readJaList<Review>('reviews'));
  const pagesData = await readJaSingle<{ reviews?: { hero?: ReviewsHero } }>('pages');
  const hero: ReviewsHero = { ...DEFAULT_REVIEWS_HERO, ...pagesData?.reviews?.hero };

  // Review·AggregateRating 마크업은 두지 않는다(자기 홍보성 리뷰 정책) — 한국어판과 동일.
  const collectionPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${JA_SITE_URL}/reviews#page`,
    url: `${JA_SITE_URL}/reviews`,
    name: 'お客様の声・レビュー — 大羅天 沈香',
    description: 'ブログに投稿された大羅天「眞」沈香オイルカプセルのレビュー集（原文リンク付き）。',
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#brand` },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: JA_SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'お客様の声', item: `${JA_SITE_URL}/reviews` },
    ],
  };

  return (
    <>
      <JsonLd data={collectionPageJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Hero — /products 와 동일한 좌우 분할 레이아웃 */}
      <section className="relative pt-40 pb-28 bg-[#0a0b10] text-white">
        <div className="relative z-10 max-w-[1440px] mx-auto px-6 md:px-16">
          <p className="section-tag mb-6">{hero.kicker}</p>
          <div className="grid grid-cols-1 md:grid-cols-[1.8fr_1fr] gap-8 md:gap-20 items-end">
            <div>
              <h1 className="section-title-kr text-white mb-5">{hero.titleKr}</h1>
            </div>
            <div>
              <p className="text-white/70 text-[0.95rem] leading-8 max-w-[780px]">
                {hero.lede}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Grid */}
      <section className="py-28 px-6 bg-[#fdfbf7]">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {reviews.map((review, i) => (
              <RevealOnScroll key={review.id} delay={i * 80}>
                <article className="bg-white p-8 border border-neutral-200 hover:border-gold-500/30 transition-colors h-full flex flex-col">
                  <div className="flex items-center justify-end gap-3 mb-4">
                    <a
                      href={review.source}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="text-xs text-neutral-400 hover:text-gold-600"
                    >
                      原文を見る ↗
                    </a>
                  </div>

                  <h2 className="font-serif text-lg mb-3">{review.title}</h2>
                  <p className="text-sm text-neutral-500 leading-8 mb-5 flex-1">{review.content}</p>

                  <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 text-[0.65rem] tracking-wider border border-gold-500/30 text-gold-600">
                        {review.product}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-600">
                      {review.author}
                      {review.age && (
                        <span className="ml-2 text-xs text-neutral-400">· {review.age}</span>
                      )}
                    </p>
                  </div>
                </article>
              </RevealOnScroll>
            ))}
          </div>

          {/* Load More Button */}
          <RevealOnScroll>
            <div className="text-center mt-14">
              <button className="btn btn-outline-dark">
                もっと見る
              </button>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-white text-center">
        <RevealOnScroll>
          <h2 className="font-serif text-2xl mb-5">沈香をお試しになったご感想をお聞かせください</h2>
          <p className="text-sm text-neutral-500 mb-6 max-w-md mx-auto">
            ZOEL LIFE製品をご購入いただいた方のご感想は、これから製品を選ぶお客様にとって大きな参考になります。
          </p>
          <Link href={jaHref('/company#contact')} className="btn btn-gold">レビューを書く</Link>
        </RevealOnScroll>
      </section>

      {/* 공개 리뷰 작성 모달 (클라이언트 컴포넌트) */}
      <ReviewFormModal />
    </>
  );
}
