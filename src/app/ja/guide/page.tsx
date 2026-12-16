import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import styles from '@/styles/zoel/story-page.module.css';
import { readJaList, readJaSingle } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import TopicLinks, { type TopicLink } from '@/components/seo/TopicLinks';
import topic from '@/components/seo/TopicHub.module.css';
import { productTopicLink } from '@/components/seo/product-topic-link';
import type { CertSection } from '@/app/brand-story/page';
import type { ProductGuide } from '@/data/productGuides';
import JsonLd from '@/components/ui/JsonLd';
import { JA_LOCALE, JA_SITE_NAME, JA_SITE_URL, SITE_URL } from '../products/_lib/ja-commerce';

// 메타 설명(111자) — 이 페이지의 섹션 제목·히어로 문구에 이미 있는 사실만으로 구성.
const GUIDE_DESCRIPTION =
  '大羅天「眞」沈香オイル製品のお召し上がり方・原材料・保管方法・ご注意・製造元および輸入元を、大きな文字で一か所にまとめました。Aquilaria agallocha (Roxb) から抽出した沈香オイルのみを使用しています。';

export const metadata: Metadata = {
  title: { absolute: '製品詳細 · お召し上がり方ガイド | 大羅天「眞」沈香' },
  description: GUIDE_DESCRIPTION,
  alternates: withHreflang(`${JA_SITE_URL}/guide`),
  openGraph: {
    type: 'website',
    url: `${JA_SITE_URL}/guide`,
    siteName: JA_SITE_NAME,
    locale: JA_LOCALE,
    title: '製品詳細 · お召し上がり方ガイド | 大羅天 沈香',
    description: GUIDE_DESCRIPTION,
    images: [`${SITE_URL}/opengraph-image.jpg`],
  },
};

export const dynamic = 'force-dynamic';

// 침향 이야기(/about-agarwood)와 동일한 story-page 레이아웃·타이포(Noto Serif KR)로 통일.
// 콘텐츠는 어드민 편집(blob), 미설정 시 코드 기본값.
export default async function JaGuidePage() {
  // 일본어판은 번역 데이터만 쓴다(한국어 코드 기본값으로 폴백하지 않는다).
  const [productGuides, products, pagesData] = await Promise.all([
    readJaList<ProductGuide>('product-guides'),
    readJaList<{ slug?: string; name?: string; shortDescription?: string; published?: boolean }>('products'),
    readJaSingle<{ brandStory?: { certificationsTab?: { sections?: CertSection[] } } }>('pages'),
  ]);

  // 인증·시험 식별 정보 — /brand-story '다양한 인증' 탭이 보여 주는 것과 같은 저장 데이터(제목·항목)만 글자로 반복한다.
  const certSections = (pagesData?.brandStory?.certificationsTab?.sections ?? []).filter(
    (s) => s?.title && Array.isArray(s.items) && s.items.length > 0,
  );

  // 관련 링크 — 이 페이지가 다루는 제품(공개 중인 것만)과 그 주제 허브.
  const relatedLinks: TopicLink[] = [
    ...productGuides.flatMap((g) => {
      const link = productTopicLink(products, g.slug);
      return link ? [link] : [];
    }),
    { href: '/agarwood-oil', label: '沈香オイル', desc: '72時間の蒸留でつくる沈香オイル — 選び方と使い方' },
    { href: '/brand-story', label: 'ブランドストーリー', desc: '20年にわたり守り続けてきた原則と生産工程、認証' },
  ].map((l) => ({ ...l, href: jaHref(l.href) }));

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: JA_SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'お召し上がり方ガイド', item: `${JA_SITE_URL}/guide` },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      {/* HERO — about-agarwood 와 동일 구조 */}
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <div className={styles.kicker}>製品詳細 · Product Guide</div>
          <div className={styles.heroMainWide}>
            <h1>
              製品<em>詳細</em>
            </h1>
            <p className={styles.lede} style={{ lineHeight: 2, maxWidth: 900 }}>
              大羅天<span style={{ color: 'var(--accent)' }}>「眞」</span>沈香オイルは、{' '}
              <i>Aquilaria agallocha</i> (Roxb) から抽出した沈香オイルのみを使用し、
              お客様の健康を第一に考え、衛生的な施設で厳格な品質管理のもとに製造した製品です。{' '}
              <strong style={{ color: 'var(--accent)', fontWeight: 400 }}>その品質を保証いたします。</strong>
            </p>
          </div>
        </div>
      </section>

      {/* 제품별 챕터 — 번호/태그 없이 중앙 정렬된 단일 칼럼 */}
      {productGuides.map((g) => (
        <section key={g.slug} id={g.slug} className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterBody} style={{ maxWidth: 860, margin: '0 auto' }}>
              <div style={{ textAlign: 'center' }}>
                {g.image && (
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      maxWidth: 460,
                      margin: '0 auto 28px',
                      aspectRatio: '1 / 1',
                      border: '1px solid rgba(212,168,67,0.2)',
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}
                  >
                    <Image
                      src={g.image}
                      alt={g.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 460px"
                      style={{ objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}

                <h3>{g.name}</h3>
                {g.tagline && (
                  <p className={styles.chapterSubtitle} style={{ textAlign: 'center' }}>
                    {g.tagline}
                  </p>
                )}
              </div>

              <div style={{ marginTop: 30, display: 'grid', gap: 18 }}>
                {g.sections.map((s) => (
                  <div
                    key={s.title}
                    style={{
                      border: '1px solid rgba(212,168,67,0.22)',
                      background: 'rgba(212,168,67,0.04)',
                      borderRadius: 4,
                      padding: '22px 24px',
                    }}
                  >
                    <h4
                      style={{
                        fontFamily: "var(--font-serif), serif",
                        fontSize: '1.16rem',
                        color: 'var(--accent-soft)',
                        fontWeight: 500,
                        marginBottom: 16,
                        lineHeight: 1.4,
                      }}
                    >
                      {s.title}
                    </h4>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {s.body.map((line, i) => (
                        <li key={i} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 12, alignItems: 'baseline' }}>
                          <span style={{ color: 'var(--accent)', fontSize: '0.5rem', lineHeight: 2.4 }} aria-hidden>
                            ●
                          </span>
                          <span style={{ fontSize: 'clamp(0.92rem, 2.5vw, 1.04rem)', color: 'rgba(255,255,255,0.82)', lineHeight: 1.95, fontWeight: 300 }}>
                            {line}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* 인증·시험 식별 정보 — /brand-story 에 공개된 항목을 글자로 반복 */}
      {certSections.length > 0 && (
        <section id="certifications" className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterBody} style={{ maxWidth: 860, margin: '0 auto' }}>
              <div style={{ textAlign: 'center' }}>
                <h3>認証・試験情報</h3>
              </div>
              <div style={{ marginTop: 30, display: 'grid', gap: 18 }}>
                {certSections.map((s) => (
                  <div
                    key={s.title}
                    style={{
                      border: '1px solid rgba(212,168,67,0.22)',
                      background: 'rgba(212,168,67,0.04)',
                      borderRadius: 4,
                      padding: '22px 24px',
                    }}
                  >
                    <h4
                      style={{
                        fontFamily: "var(--font-serif), serif",
                        fontSize: '1.16rem',
                        color: 'var(--accent-soft)',
                        fontWeight: 500,
                        marginBottom: 16,
                        lineHeight: 1.4,
                      }}
                    >
                      {s.title}
                    </h4>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {s.items.map((line, i) => (
                        <li key={i} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 12, alignItems: 'baseline' }}>
                          <span style={{ color: 'var(--accent)', fontSize: '0.5rem', lineHeight: 2.4 }} aria-hidden>
                            ●
                          </span>
                          <span style={{ fontSize: 'clamp(0.92rem, 2.5vw, 1.04rem)', color: 'rgba(255,255,255,0.82)', lineHeight: 1.95, fontWeight: 300 }}>
                            {line}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <p className={topic.inlineLinks} style={{ justifyContent: 'center' }}>
                <Link href={jaHref('/brand-story#tab-1')}>
                  大羅天の認証を見る <span aria-hidden="true">→</span>
                </Link>
              </p>
            </div>
          </div>
        </section>
      )}

      <TopicLinks title="あわせて読みたい沈香のお話" links={relatedLinks} />

      {/* 문의 CTA */}
      <section className={styles.chapter}>
        <div className={styles.wrap}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 'clamp(0.9rem, 2.5vw, 1.02rem)', color: 'rgba(255,255,255,0.72)', lineHeight: 1.95, fontWeight: 300, marginBottom: 24 }}>
              ご不明な点がございましたら、お気軽にお問い合わせください。丁寧にご案内いたします。
            </p>
            <Link href={jaHref('/company#contact')} className="btn btn-gold">
              お問い合わせ
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
