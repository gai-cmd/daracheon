import Image from 'next/image';
import Link from 'next/link';
import JsonLd from '@/components/ui/JsonLd';
import { SITE_URL } from '@/lib/seo/image';
import { faqPageNode, type FaqEntry } from '@/lib/seo/home-faq';
import story from '@/styles/zoel/story-page.module.css';
import styles from '@/components/seo/TopicHub.module.css';
import type { TopicHubContent, TopicProduct } from '@/components/seo/TopicHub';
import type { FurtherReadingPost } from '@/lib/blog/further-reading';
import { buildCitations, doiUrl } from '@/lib/blog/references';
import type { BlogReference } from '@/content/blog-references';
import { jaHref } from '@/lib/ja/href';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import { imageObjectJa } from '@/app/ja/blog/_lib/blog-ja';
import ViewBar, { type ViewBarProps } from '../_components/ViewBar';
import { viewBarsByKey } from '../_components/view-metrics';

/**
 * src/components/seo/TopicHub(+FaqSection·TopicLinks·FurtherReading)의 일본어판.
 * 화면 구조·CSS 는 원본과 같고, 고정 라벨 번역·내부 링크 /ja 변환·JSON-LD inLanguage ja-JP 만 다르다.
 * content.path 는 원본 경로(/agarwood-oil 등)이므로 URL 은 /ja 를 붙여 만든다.
 */

function JaFaqSection({ title, entries }: { title: string; entries: FaqEntry[] }) {
  return (
    <section id="faq" className={`${story.chapter} ${story.chapterAlt} ${styles.anchor}`} aria-labelledby="faq-title">
      <div className={story.wrap}>
        <h2 id="faq-title" className={styles.centerTitle}>
          {title}
        </h2>
        <div className={styles.faqList}>
          {entries.map((f, i) => (
            <details key={f.q} className={styles.faqItem} open={i === 0}>
              <summary className={styles.faqSummary}>
                <h3 className={styles.faqQ}>{f.q}</h3>
                <span className={styles.faqIcon} aria-hidden="true" />
              </summary>
              <p className={styles.faqA}>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function JaTopicLinks({ title, links }: { title: string; links: TopicHubContent['related'] }) {
  return (
    <section className={story.chapter} aria-labelledby="topic-links-title">
      <div className={story.wrap}>
        <h2 id="topic-links-title" className={styles.centerTitle}>
          {title}
        </h2>
        <ul className={styles.related}>
          {links.map((r) => (
            <li key={r.href}>
              <Link href={jaHref(r.href)} className={styles.relatedCard}>
                <span className={styles.relatedLabel}>{r.label}</span>
                <span className={styles.relatedDesc}>{r.desc}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function JaFurtherReading({
  posts,
  viewBars,
}: {
  posts: FurtherReadingPost[];
  viewBars?: Record<string, ViewBarProps>;
}) {
  if (posts.length === 0) return null;
  return (
    <section className={story.chapter} aria-labelledby="further-reading-title">
      <div className={story.wrap}>
        <h2 id="further-reading-title" className={styles.centerTitle}>
          あわせて読みたい
        </h2>
        <ul className={styles.related}>
          {posts.map((p) => (
            <li key={p.slug}>
              <Link href={`/ja/blog/${p.slug}`} className={styles.relatedCard}>
                <span className={styles.relatedLabel}>{p.title}</span>
                {viewBars?.[p.slug] && <ViewBar {...viewBars[p.slug]} />}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 참고 문헌 저자 표기 '외' → 'ほか'. */
function jaAuthors(authors: string): string {
  return authors.replace(/\s외$/, ' ほか');
}

export default async function JaTopicHub({
  content,
  products,
  furtherReading = [],
  references = [],
}: {
  content: TopicHubContent;
  products: TopicProduct[];
  furtherReading?: FurtherReadingPost[];
  references?: BlogReference[];
}) {
  const url = `${SITE_URL}/ja${content.path}`;
  const showProducts = Boolean(content.productsTitle);

  // 허브 5곳이 공유하는 조회수 바 — 페이지 렌더마다 지표를 한 번 읽고, 비율은 블록(제품·関連記事)별로 계산한다.
  const pageMetrics = await getJaPageMetrics();
  const productBars = showProducts
    ? viewBarsByKey(products.map((p) => [p.slug, jaHref(`/products/${p.slug}`)] as const), pageMetrics)
    : undefined;
  const readingBars = viewBarsByKey(
    furtherReading.map((p) => [p.slug, `/ja/blog/${p.slug}`] as const),
    pageMetrics,
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: content.headline,
        description: content.description,
        inLanguage: 'ja-JP',
        url,
        mainEntityOfPage: url,
        datePublished: content.datePublished,
        dateModified: content.dateModified,
        author: { '@id': `${SITE_URL}/#organization` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@type': 'Thing', ...content.about },
        ...(content.heroImage
          ? { image: imageObjectJa({ url: content.heroImage.src, caption: content.heroImage.alt }) }
          : {}),
        articleSection: content.sections.map((s) => s.title),
        ...(references.length > 0 ? { citation: buildCitations(references, []) } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
          { '@type': 'ListItem', position: 2, name: content.breadcrumbName, item: url },
        ],
      },
      {
        ...faqPageNode(`${url}#faq`, content.faq, { isPartOf: { '@id': `${SITE_URL}/#website` } }),
        inLanguage: 'ja-JP',
      },
      ...(showProducts && products.length > 0
        ? [
            {
              '@type': 'ItemList',
              '@id': `${url}#products`,
              name: content.productsTitle,
              itemListElement: products.map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: p.name,
                url: `${SITE_URL}${jaHref(`/products/${p.slug}`)}`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <section className={story.hero}>
        {content.heroImage && (
          <Image
            src={content.heroImage.src}
            alt={content.heroImage.alt}
            fill
            sizes="100vw"
            priority
            style={{ objectFit: 'cover', opacity: 0.32 }}
          />
        )}
        <div className={story.wrap}>
          <nav className={styles.crumbs} aria-label="パンくずリスト">
            <Link href="/ja">ホーム</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{content.breadcrumbName}</span>
          </nav>
          <div className={story.kicker}>{content.kicker}</div>
          <div className={story.heroMainWide}>
            <h1>
              {content.h1}
              <br />
              <em>{content.h1Em}</em>
            </h1>
            <p className={story.lede}>{content.lede}</p>
          </div>
          <p className={styles.crumbs} style={{ margin: '18px 0 0' }}>
            最終更新 <time dateTime={content.dateModified}>{content.dateModified.replace(/-/g, '.')}</time>
            <span aria-hidden="true">·</span>
            株式会社 ZOEL LIFE
          </p>
        </div>
      </section>

      <nav className={styles.toc} aria-label="このページの目次">
        <div className={story.wrap}>
          <ol className={styles.tocList}>
            {content.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>
                  <span className={styles.tocNum}>{s.num}</span>
                  {s.title}
                </a>
              </li>
            ))}
            {showProducts && (
              <li>
                <a href="#products">
                  <span className={styles.tocNum}>{String(content.sections.length + 1).padStart(2, '0')}</span>
                  {content.productsTitle}
                </a>
              </li>
            )}
            <li>
              <a href="#faq">
                <span className={styles.tocNum}>
                  {String(content.sections.length + (showProducts ? 2 : 1)).padStart(2, '0')}
                </span>
                {content.faqTitle}
              </a>
            </li>
          </ol>
        </div>
      </nav>

      {content.sections.map((s, idx) => (
        <section
          key={s.id}
          id={s.id}
          className={`${story.chapter} ${idx % 2 === 1 ? story.chapterAlt : ''} ${styles.anchor}`}
          aria-labelledby={`${s.id}-title`}
        >
          <div className={story.wrap}>
            <div className={story.chapterGrid}>
              <div>
                <div className={story.chapterNum}>{s.num}</div>
                <div className={story.chapterTag}>{s.tag}</div>
              </div>
              <div className={story.chapterBody}>
                <h2 id={`${s.id}-title`}>{s.title}</h2>
                {s.lead && <p className={story.chapterSubtitle}>{s.lead}</p>}
                {s.paragraphs?.map((p, i) => (
                  <p key={i} className={styles.para}>
                    {p}
                  </p>
                ))}

                {s.image && (
                  <figure className={styles.figure}>
                    <div className={styles.figureImg}>
                      <Image src={s.image.src} alt={s.image.alt} fill sizes="(max-width: 900px) 100vw, 760px" style={{ objectFit: 'cover' }} />
                    </div>
                    {s.image.caption && <figcaption>{s.image.caption}</figcaption>}
                  </figure>
                )}

                {s.steps && (
                  <ol className={styles.steps}>
                    {s.steps.map((st) => (
                      <li key={st.label + st.title} className={styles.step}>
                        <span className={styles.stepLabel}>{st.label}</span>
                        <div>
                          <h3 className={styles.stepTitle}>{st.title}</h3>
                          <p className={styles.stepDesc}>{st.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {s.table && (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <caption>{s.table.caption}</caption>
                      <thead>
                        <tr>
                          {s.table.head.map((h) => (
                            <th key={h} scope="col">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {s.table.rows.map((r) => (
                          <tr key={r[0]}>
                            <th scope="row">{r[0]}</th>
                            {r.slice(1).map((c, j) => (
                              <td key={j}>{c}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {s.blocks?.map((b, i) => (
                  <div key={i} className={styles.block}>
                    {b.title && <h3 className={styles.blockTitle}>{b.title}</h3>}
                    {b.paragraphs?.map((p, j) => (
                      <p key={j} className={styles.para}>
                        {p}
                      </p>
                    ))}
                    {b.bullets && (
                      <ul className={styles.bullets}>
                        {b.bullets.map((li) => (
                          <li key={li}>{li}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}

                {s.links && (
                  <p className={styles.inlineLinks}>
                    {s.links.map((l) => (
                      <Link key={l.href} href={jaHref(l.href)}>
                        {l.label} <span aria-hidden="true">→</span>
                      </Link>
                    ))}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ))}

      {showProducts && (
      <section id="products" className={`${story.chapter} ${styles.anchor}`} aria-labelledby="products-title">
        <div className={story.wrap}>
          <h2 id="products-title" className={styles.centerTitle}>
            {content.productsTitle}
          </h2>
          <p className={styles.centerLead}>{content.productsLead}</p>
          {products.length > 0 ? (
            <ul className={styles.products}>
              {products.map((p) => (
                <li key={p.slug}>
                  <Link href={jaHref(`/products/${p.slug}`)} className={styles.product}>
                    <span className={styles.productImg}>
                      {p.image && (
                        <Image src={p.image} alt={`${p.name} — 大羅天「眞」沈香`} fill sizes="(max-width: 640px) 50vw, 260px" style={{ objectFit: 'cover' }} />
                      )}
                    </span>
                    {productBars?.[p.slug] && (
                      <div style={{ padding: '0 16px' }}>
                        <ViewBar {...productBars[p.slug]} />
                      </div>
                    )}
                    {p.category && <span className={styles.productCat}>{p.category}</span>}
                    <h3 className={styles.productName}>{p.name}</h3>
                    {p.shortDescription && <p className={styles.productDesc}>{p.shortDescription}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.centerLead}>
              <Link href={jaHref('/products')}>すべての製品を見る →</Link>
            </p>
          )}
        </div>
      </section>
      )}

      <JaFaqSection title={content.faqTitle} entries={content.faq} />

      {references.length > 0 && (
        <section id="references" className={`${story.chapter} ${styles.anchor}`} aria-labelledby="references-title">
          <div className={story.wrap}>
            <h2 id="references-title" className={styles.centerTitle}>
              参考文献
            </h2>
            <ul className={styles.bullets} style={{ maxWidth: 760, margin: '26px auto 0' }}>
              {references.map((r) => (
                <li key={r.doi}>
                  {jaAuthors(r.authors)} ({r.year}). {r.journal}.{' '}
                  <span className={styles.inlineLinks} style={{ display: 'inline', margin: 0 }}>
                    <a href={doiUrl(r.doi)} target="_blank" rel="noopener noreferrer">
                      doi.org/{r.doi}
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <JaTopicLinks title="あわせて読みたい沈香のお話" links={content.related} />
      <JaFurtherReading posts={furtherReading} viewBars={readingBars} />
    </>
  );
}
