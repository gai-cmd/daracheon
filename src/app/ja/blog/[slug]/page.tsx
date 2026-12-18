import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import BodyImageClicks from '@/components/analytics/BodyImageClicks';
import ClickStat from '@/components/analytics/ClickStat';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import JsonLd from '@/components/ui/JsonLd';
import { readDataSafe } from '@/lib/db';
import { readJaList } from '@/lib/ja/data';
import type { AdminUser } from '@/lib/admin-users';
import { normalizeArticleHtmlForDarkTheme } from '@/lib/blog/theme-normalize';
import { stripEmptyFigcaptions } from '@/lib/blog/sanitize';
import { normalizeArticleStructure } from '@/lib/blog/article-structure';
import { isOptimizableBlobImage, optimizeBodyImages } from '@/lib/blog/image-optimize';
import { rewriteSmartstoreLinks } from '@/data/store';
import { type BlogCategory, type BlogPost } from '@/types/blog';
import {
  authorDisplayName,
  blogOgTitle,
  selectPopularPosts,
  selectRelatedPosts,
  selectRelatedRail,
  urlMatchesHost,
} from '@/lib/blog/post-seo';
import { buildCitations, doiUrl, referencesForSlug } from '@/lib/blog/references';
import styles from '@/app/blog/[slug]/BlogArticle.module.css';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import BlogCard, { blogCardMetrics } from '../_components/BlogCard';
import ViewBar from '../../_components/ViewBar';
import {
  formatJaDate,
  formatShortDate,
  imageObjectJa,
  isBrandAuthorJa,
  jaAuthors,
  jaBlogMetaTitle,
  jaBlogTitle,
  JA_SITE_NAME,
  rewriteInternalHrefs,
  topicHubsForCategoryJa,
} from '../_lib/blog-ja';

const SITE_URL = 'https://zoellife.com';
const absUrl = (u: string) => (u.startsWith('/') ? `${SITE_URL}${u}` : u);

// 사이드바 글 목록의 조회수 바는 항목 너비 전체를 쓴다. .postItem 의 아래 여백(11px)을 바가 이어받는다.
const RAIL_BAR_STYLE = { margin: '-8px 2px 0', paddingBottom: 11 } as const;

export const dynamic = 'force-dynamic';

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

// 일본어판 데이터는 발행 글만 담고 있다(초안 미리보기 없음).
const getPublishedList = cache(async () =>
  (await readJaList<BlogPost>('blogPosts')).filter((p) => p.status === 'published'),
);
const getCategories = cache(() => readJaList<BlogCategory>('blogCategories'));
const getPublishedPost = cache(async (slug: string) =>
  (await getPublishedList()).find((p) => p.slug === slug) ?? null,
);

const getAuthorName = cache(async (author: string, authorEmail?: string) => {
  const admins = authorEmail ? await readDataSafe<AdminUser>('admin-users') : [];
  return authorDisplayName({ author, authorEmail }, admins);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const post = await getPublishedPost(decodeSlug(rawSlug));
  if (!post) return { title: { absolute: '記事が見つかりません | 大羅天「眞」沈香' } };

  const title = jaBlogTitle(post);
  const ogTitle = blogOgTitle(title);
  const description = post.seoDescription ?? post.excerpt;
  const image = post.ogImage ?? post.coverImage ?? '/opengraph-image.jpg';
  const url = `${SITE_URL}/ja/blog/${post.slug}`;

  return {
    title: jaBlogMetaTitle(post),
    description,
    keywords: post.seoKeywords ?? post.tags,
    alternates: withHreflang(url),
    openGraph: {
      type: 'article',
      url,
      siteName: JA_SITE_NAME,
      locale: 'ja_JP',
      title: ogTitle,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [await getAuthorName(post.author, post.authorEmail)],
      tags: post.tags,
      images: image ? [{ url: image, alt: post.title }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function JaBlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const slug = decodeSlug(rawSlug);
  const [post, posts, categories, pageMetrics] = await Promise.all([
    getPublishedPost(slug),
    getPublishedList(),
    getCategories(),
    getJaPageMetrics(),
  ]);
  if (!post) notFound();

  const category = categories.find((c) => c.id === post.categoryId);
  // 한국어 글과 같은 렌더 파이프라인 + 내부 링크를 /ja 경로로 변환.
  const cleanHtml = rewriteInternalHrefs(
    rewriteSmartstoreLinks(stripEmptyFigcaptions(normalizeArticleHtmlForDarkTheme(post.content))),
  );
  const bodyHtml = optimizeBodyImages(normalizeArticleStructure(cleanHtml));
  const coverOptimizable = post.coverImage ? isOptimizableBlobImage(post.coverImage) : false;

  const published = posts
    .filter((p) => p.status === 'published')
    .sort((a, b) =>
      (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)
    );

  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);
  const categoryCounts = new Map<string, number>();
  for (const p of published) {
    categoryCounts.set(p.categoryId, (categoryCounts.get(p.categoryId) ?? 0) + 1);
  }
  const navCategories =
    published.length > 0
      ? sortedCategories.filter((c) => (categoryCounts.get(c.id) ?? 0) > 0)
      : sortedCategories;

  const popular = selectPopularPosts(post, published, 5);
  const { posts: relatedRail, crossCategory: relatedRailMixed } = selectRelatedRail(
    post,
    published,
    5,
  );
  const topicHubs = topicHubsForCategoryJa(post.categoryId);
  const related = selectRelatedPosts(post, published, 3);

  const currentIdx = published.findIndex((p) => p.id === post.id);
  const newerPost = currentIdx > 0 ? published[currentIdx - 1] : null;
  const olderPost =
    currentIdx >= 0 && currentIdx < published.length - 1
      ? published[currentIdx + 1]
      : null;

  // 조회수 바 — 비율은 목록 블록(이전·다음 글, 인기 글, 사이드 관련 글, 하단 관련 글)별로 계산한다.
  // GA4 가 없으면 빈 Map 이라 바를 그리지 않는다.
  const pnBars = blogCardMetrics(
    [olderPost, newerPost].filter((p): p is NonNullable<typeof p> => p !== null),
    pageMetrics,
  );
  const popularBars = blogCardMetrics(popular, pageMetrics);
  const railBars = blogCardMetrics(relatedRail, pageMetrics);
  const relatedBars = blogCardMetrics(related, pageMetrics);

  const CITATION_HOSTS = [
    'doi.org',
    'koreascience.kr',
    'koreascience.or.kr',
    'kci.go.kr',
    'encykorea.aks.ac.kr',
    'cites.org',
    'mdpi.com',
    'sciencedirect.com',
    'link.springer.com',
    'springer.com',
    'pubs.rsc.org',
    'dbpia.co.kr',
    'pubmed.ncbi.nlm.nih.gov',
    'ncbi.nlm.nih.gov',
    'onlinelibrary.wiley.com',
    'frontiersin.org',
    'nature.com',
    'tandfonline.com',
  ];
  const citationUrls = Array.from(
    new Set(Array.from(cleanHtml.matchAll(/href=["']([^"']+)["']/g)).map((m) => m[1]))
  ).filter((u) => urlMatchesHost(u, CITATION_HOSTS));
  const references = referencesForSlug(post.slug);
  const citations = buildCitations(references, citationUrls);

  const authorName = await getAuthorName(post.author, post.authorEmail);
  const authorEntity = isBrandAuthorJa(authorName)
    ? { '@id': `${SITE_URL}/#organization` }
    : {
        '@type': 'Person',
        name: authorName,
        worksFor: { '@id': `${SITE_URL}/#organization` },
      };

  const postUrl = `${SITE_URL}/ja/blog/${post.slug}`;
  const postJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${postUrl}#article`,
    headline: post.title,
    description: post.excerpt,
    image: imageObjectJa({
      // 일본어판 전용 썸네일은 /public 상대 경로라 구조화 데이터에서는 절대 URL로 바꾼다.
      url: absUrl(post.coverImage ?? post.ogImage ?? `${SITE_URL}/opengraph-image.jpg`),
      name: post.title,
      caption: post.excerpt || post.title,
      datePublished: post.publishedAt ?? post.createdAt,
    }),
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    author: authorEntity,
    publisher: { '@id': `${SITE_URL}/#organization` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    keywords: (post.seoKeywords ?? post.tags).join(', '),
    articleSection: category?.name,
    ...(citations.length ? { citation: citations } : {}),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
      { '@type': 'ListItem', position: 2, name: 'ブログ', item: `${SITE_URL}/ja/blog` },
      ...(category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: category.name,
              item: `${SITE_URL}/ja/blog/category/${category.id}`,
            },
            { '@type': 'ListItem', position: 4, name: post.title, item: postUrl },
          ]
        : [{ '@type': 'ListItem', position: 3, name: post.title, item: postUrl }]),
    ],
  };

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const publishedDate = formatJaDate(post.publishedAt ?? post.createdAt);

  return (
    <>
      <JsonLd data={postJsonLd} />
      <JsonLd data={breadcrumb} />

      <article className={styles.page}>
        <header className={styles.header}>
          <div className={styles.shell}>
            <div className={styles.crumbs}>
              <Link href="/ja/blog">ブログ</Link>
              {category && (
                <>
                  <span className={styles.sep}>›</span>
                  <Link href={`/ja/blog/category/${category.id}`}>{category.name}</Link>
                </>
              )}
            </div>
            <h1 className={styles.title}>{post.title}</h1>
            {/* 일본어판은 작성자 이메일을 화면·구조화 데이터에 싣지 않는다. */}
            <div className={styles.byline}>
              <span className={styles.bylineName}>{authorName}</span>
            </div>
            {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
            <div className={styles.meta}>
              <time dateTime={post.publishedAt ?? post.createdAt}>{publishedDate}</time>
              {post.updatedAt && formatJaDate(post.updatedAt) !== publishedDate && (
                <>
                  <span className={styles.dot}>·</span>
                  <span>
                    更新{' '}
                    <time dateTime={post.updatedAt}>{formatJaDate(post.updatedAt)}</time>
                  </span>
                </>
              )}
              {post.readingTime && (
                <>
                  <span className={styles.dot}>·</span>
                  <span>{post.readingTime}分で読めます</span>
                </>
              )}
            </div>
          </div>
        </header>

        <div className={styles.shell}>
          <div className={styles.layout}>
            <aside className={styles.leftRail} aria-label="ブログのカテゴリ">
              <nav className={styles.railBox}>
                <h2 className={styles.railHeading}>カテゴリ</h2>
                <ul className={styles.catList}>
                  <li>
                    <Link href="/ja/blog" className={styles.catLink}>
                      <span>すべて</span>
                      <span className={styles.catCount}>{published.length}</span>
                    </Link>
                  </li>
                  {navCategories.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/ja/blog/category/${c.id}`}
                        className={`${styles.catLink} ${
                          c.id === post.categoryId ? styles.catActive : ''
                        }`}
                      >
                        <span>{c.name}</span>
                        <span className={styles.catCount}>
                          {categoryCounts.get(c.id) ?? 0}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>

            <div className={styles.main}>
              {post.coverImage && (
                <div className={styles.cover} data-track-id={`ja:post:${post.slug}:cover`}>
                  {coverOptimizable ? (
                    <Image
                      src={post.coverImage}
                      alt={post.title}
                      width={1600}
                      height={900}
                      priority
                      style={{ height: 'auto' }}
                      sizes="(min-width: 1280px) 1100px, (min-width: 1024px) 75vw, 100vw"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      fetchPriority="high"
                      decoding="async"
                    />
                  )}
                </div>
              )}
              {post.coverImage && <ClickStat id={`ja:post:${post.slug}:cover`} />}

              <div
                className={styles.article}
                data-track-body={`ja:post:${post.slug}:body`}
                data-reading-surface
                dangerouslySetInnerHTML={{ __html: bodyHtml }}
              />
              <BodyImageClicks prefix={`ja:post:${post.slug}:body`} />

              {references.length > 0 && (
                <section className={styles.refs} aria-label="参考文献">
                  <h2 className={styles.refsHeading}>参考文献</h2>
                  <ol className={styles.refsList}>
                    {references.map((r) => (
                      <li key={r.doi}>
                        {jaAuthors(r.authors)} ({r.year}). {r.title}. <em>{r.journal}</em>.{' '}
                        <a href={doiUrl(r.doi)} target="_blank" rel="noopener noreferrer">
                          doi.org/{r.doi}
                        </a>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {post.tags.length > 0 && (
                <div className={styles.tags}>
                  {post.tags.map((t) => (
                    <span key={t} className={styles.tag}>
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              {(newerPost || olderPost) && (
                <nav className={styles.pnNav} aria-label="前の記事 / 次の記事">
                  {olderPost ? (
                    <Link href={`/ja/blog/${olderPost.slug}`} className={styles.pnCard}>
                      <span className={styles.pnLabel}>← 前の記事</span>
                      <span className={styles.pnTitle}>{olderPost.title}</span>
                      {pnBars.has(olderPost.slug) && (
                        <div style={{ alignSelf: 'stretch' }}>
                          <ViewBar {...pnBars.get(olderPost.slug)!} />
                        </div>
                      )}
                    </Link>
                  ) : (
                    <span className={styles.pnEmpty} />
                  )}
                  {newerPost ? (
                    <Link
                      href={`/ja/blog/${newerPost.slug}`}
                      className={`${styles.pnCard} ${styles.pnNext}`}
                    >
                      <span className={styles.pnLabel}>次の記事 →</span>
                      <span className={styles.pnTitle}>{newerPost.title}</span>
                      {pnBars.has(newerPost.slug) && (
                        <div style={{ alignSelf: 'stretch' }}>
                          <ViewBar {...pnBars.get(newerPost.slug)!} />
                        </div>
                      )}
                    </Link>
                  ) : (
                    <span className={styles.pnEmpty} />
                  )}
                </nav>
              )}

              {topicHubs.length > 0 && (
                <nav className={styles.pnNav} aria-label="関連トピック">
                  {topicHubs.map((h) => (
                    <Link key={h.href} href={h.href} className={styles.pnCard}>
                      <span className={styles.pnLabel}>関連トピック</span>
                      <span className={styles.pnTitle}>{h.label}</span>
                    </Link>
                  ))}
                </nav>
              )}
            </div>

            <aside className={styles.sideRail} aria-label="人気の記事と関連記事">
              <div className={styles.railSticky}>
                {popular.length > 0 && (
                  <section className={styles.railBox}>
                    <h2 className={styles.railHeading}>人気の記事</h2>
                    <ul className={styles.postList}>
                      {popular.map((p, i) => (
                        <li key={p.id}>
                          <Link href={`/ja/blog/${p.slug}`} className={styles.postItem} data-track-id={`ja:post-rail:${p.slug}`}>
                            <span className={styles.rank}>
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <span className={styles.postText}>
                              <span className={styles.postTitle}>{p.title}</span>
                              <span className={styles.postDate}>
                                {formatShortDate(p.publishedAt ?? p.createdAt)}
                              </span>
                              <ClickStat id={`ja:post-rail:${p.slug}`} />
                            </span>
                          </Link>
                          {popularBars.has(p.slug) && (
                            <div style={RAIL_BAR_STYLE}>
                              <ViewBar {...popularBars.get(p.slug)!} />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {relatedRail.length > 0 && (
                  <section className={styles.railBox}>
                    <h2 className={styles.railHeading}>
                      関連記事{category && !relatedRailMixed ? ` — ${category.name}` : ''}
                    </h2>
                    <ul className={styles.postList}>
                      {relatedRail.map((p) => (
                        <li key={p.id}>
                          <Link href={`/ja/blog/${p.slug}`} className={styles.postItem} data-track-id={`ja:post-rail:${p.slug}`}>
                            {p.coverImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={p.coverImage}
                                alt=""
                                className={styles.thumb}
                                loading="lazy"
                              />
                            ) : (
                              <span className={styles.thumbFallback} />
                            )}
                            <span className={styles.postText}>
                              <span className={styles.postTitle}>{p.title}</span>
                              <span className={styles.postDate}>
                                {formatShortDate(p.publishedAt ?? p.createdAt)}
                              </span>
                              <ClickStat id={`ja:post-rail:${p.slug}`} />
                            </span>
                          </Link>
                          {railBars.has(p.slug) && (
                            <div style={RAIL_BAR_STYLE}>
                              <ViewBar {...railBars.get(p.slug)!} />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </aside>
          </div>
        </div>

        {related.length > 0 && (
          <section className={styles.related}>
            <div className={styles.shell}>
              <h2 className={styles.relatedHeading}>関連記事</h2>
              <div className={styles.relatedGrid}>
                {related.map((p) => (
                  <BlogCard
                    key={p.id}
                    post={p}
                    category={categoryMap.get(p.categoryId)}
                    metrics={relatedBars.get(p.slug)}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  );
}
