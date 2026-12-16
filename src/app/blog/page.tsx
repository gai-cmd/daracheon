import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/ui/JsonLd';
import { readPublishedPostListSafe, readCategoriesCachedSafe } from '@/lib/blog/store';
import { readDataSafe } from '@/lib/db';
import type { AdminUser } from '@/lib/admin-users';
import { authorDisplayName, BLOG_INDEX_HUBS, isBrandAuthor } from '@/lib/blog/post-seo';
import { type BlogCategory, type BlogPost } from '@/types/blog';
import BlogCard from './BlogCard';
import { viewBarsByKey } from '@/app/ja/_components/view-metrics';
import { getKoPageMetricsForAdmin } from '@/lib/ja/admin-metrics';
import BlogPagination, { parseBlogPage } from './BlogPagination';

const SITE_URL = 'https://zoellife.com';
const POSTS_PER_PAGE = 12;

export const dynamic = 'force-dynamic';

interface BlogSearchParams {
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ searchParams }: BlogSearchParams): Promise<Metadata> {
  const page = parseBlogPage((await searchParams).page);
  // 2페이지 이후는 자기 자신을 canonical 로 — 페이지별 URL 이 각각 색인 자격을 갖는다.
  const canonical = page > 1 ? `${SITE_URL}/blog?page=${page}` : `${SITE_URL}/blog`;
  const pageSuffix = page > 1 ? ` — ${page}페이지` : '';
  return buildMetadata(canonical, pageSuffix);
}

function buildMetadata(canonical: string, pageSuffix: string): Metadata {
  return {
  title: `대라천 블로그 — 침향 이야기, 농장 기록, 효능 자료${pageSuffix}`,
  description:
    '대라천 ZOEL LIFE 침향 블로그. 베트남 하띤 직영 농장의 생산 기록, 침향 효능과 사용법, 정통 침향 지식을 정리해 공개합니다.',
  keywords: [
    '대라천 블로그',
    'ZOEL LIFE 블로그',
    '침향 블로그',
    '침향 이야기',
    '침향 효능',
    '침향 농장',
    '침향 지식',
  ],
  alternates: withHreflang(canonical),
  openGraph: {
    type: 'website',
    url: canonical,
    siteName: '대라천 ZOEL LIFE',
    locale: 'ko_KR',
    title: `대라천 블로그 — 침향 이야기, 농장 기록, 효능 자료${pageSuffix}`,
    description: '베트남 하띤 직영 농장 기록 · 침향 효능 · 정통 침향 지식.',
    images: ['/opengraph-image.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '대라천 블로그',
    description: '침향 이야기, 농장 기록, 효능 자료.',
    images: ['/twitter-image.jpg'],
  },
  };
}

export default async function BlogListPage({ searchParams }: BlogSearchParams) {
  const page = parseBlogPage((await searchParams).page);
  // 본문 없는 발행 글 목록 + 카테고리 — 둘 다 캐시(어드민 저장 시 즉시 비워짐).
  const [posts, categories, pageMetrics] = await Promise.all([
    readPublishedPostListSafe(),
    readCategoriesCachedSafe(),
    getKoPageMetricsForAdmin(),
  ]);

  const published = posts
    .filter((p) => p.status === 'published')
    .sort((a, b) =>
      (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)
    );

  // 12편/페이지 숫자 페이지네이션. 범위 밖 페이지는 404 — 빈 페이지가
  // 중복 URL 로 색인되는 것을 막는다.
  const totalPages = Math.max(1, Math.ceil(published.length / POSTS_PER_PAGE));
  if (page > totalPages) notFound();
  const pagePosts = published.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const viewMetrics = viewBarsByKey(
    pagePosts.map((p) => [p.slug, `/blog/${p.slug}`] as const),
    pageMetrics,
  );

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  // 발행 글이 없는 카테고리는 탐색 줄에서 숨긴다. 글 읽기 실패(목록 읽기 → [])
  // 일 때는 숨기지 않는다 — 일시 장애로 카테고리가 통째로 사라지는 것 방지.
  const usedCategoryIds = new Set(published.map((p) => p.categoryId));
  const sortedCategories = [...categories]
    .filter((c) => published.length === 0 || usedCategoryIds.has(c.id))
    .sort((a, b) => a.order - b.order);

  // 작성자 이름은 글 상세와 같은 표시 이름을 쓴다(저장된 author 가 로그인 아이디인 글이 있다).
  // JSON-LD 는 1페이지에만 싣기 때문에 그때만 어드민 계정 목록을 읽는다.
  const admins =
    page === 1 && published.some((p) => p.authorEmail)
      ? await readDataSafe<AdminUser>('admin-users')
      : [];

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${SITE_URL}/blog#blog`,
    name: '대라천 블로그',
    url: `${SITE_URL}/blog`,
    description: '베트남 하띤 직영 침향 농장 기록 · 침향 효능 · 정통 침향 지식.',
    // 상세 페이지와 동일하게 정규 Organization 노드를 @id 참조(엔티티 표기 일관).
    publisher: { '@id': `${SITE_URL}/#organization` },
    // 발행 글 전부 — 목록은 페이지로 나뉘어도 Blog 노드는 1페이지에 한 번만 나가므로 전체를 싣는다.
    blogPost: published.map((p) => {
      const authorName = authorDisplayName(p, admins);
      return {
        '@type': 'BlogPosting',
        headline: p.title,
        url: `${SITE_URL}/blog/${p.slug}`,
        datePublished: p.publishedAt ?? p.createdAt,
        dateModified: p.updatedAt,
        author: isBrandAuthor(authorName)
          ? { '@id': `${SITE_URL}/#organization` }
          : {
              '@type': 'Person',
              name: authorName,
              // 작성자 개별 페이지가 없어 url 은 생략, 소속만 정규 Organization 노드로 참조.
              worksFor: { '@id': `${SITE_URL}/#organization` },
            },
        image: p.coverImage,
      };
    }),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: '블로그', item: `${SITE_URL}/blog` },
    ],
  };

  return (
    <>
      {/* Blog 노드(발행 글 전체 목록 포함)는 대표 URL 인 1페이지에만 싣는다. */}
      {page === 1 && <JsonLd data={blogJsonLd} />}
      <JsonLd data={breadcrumb} />

      <main className="min-h-screen bg-luxury-black text-luxury-cream">
        <section className="border-b border-luxury-bronze/20 px-7 py-16 lg:px-16 md:py-24">
          <div className="mx-auto max-w-[1312px]">
            <p className="text-xs uppercase tracking-[0.3em] text-luxury-gold">JOURNAL</p>
            <h1 className="mt-3 text-3xl font-semibold md:text-5xl">대라천 블로그</h1>
            <p className="mt-3 max-w-2xl text-sm text-luxury-cream/70 md:text-base">
              베트남 하띤 직영 농장에서 길어 올린 기록, 침향의 역사와 효능, 그리고 정통 침향이 무엇인지를
              꾸준히 글로 정리합니다.
            </p>
          </div>
        </section>

        {/* Categories */}
        {sortedCategories.length > 0 && (
          <nav className="border-b border-luxury-bronze/20 px-7 py-4 lg:px-16">
            <div className="mx-auto flex max-w-[1312px] flex-wrap items-center gap-2">
              <Link
                href="/blog"
                className="rounded-full border border-luxury-gold/60 bg-luxury-gold/10 px-3 py-1 text-xs text-luxury-gold"
              >
                전체
              </Link>
              {sortedCategories.map((c) => (
                <Link
                  key={c.id}
                  href={`/blog/category/${c.id}`}
                  className="rounded-full border border-luxury-bronze/40 px-3 py-1 text-xs text-luxury-cream/70 transition hover:border-luxury-gold/60 hover:text-luxury-gold"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {/* 주제 허브 6개 — 카테고리 줄과 같은 알약 링크. 라벨은 푸터의 허브 링크와 같은 글자. */}
        <nav aria-label="관련 주제" className="border-b border-luxury-bronze/20 px-7 py-4 lg:px-16">
          <div className="mx-auto flex max-w-[1312px] flex-wrap items-center gap-2">
            <span className="text-xs text-luxury-gold">관련 주제</span>
            {BLOG_INDEX_HUBS.map((h) => (
              <Link
                key={h.href}
                href={h.href}
                className="rounded-full border border-luxury-bronze/40 px-3 py-1 text-xs text-luxury-cream/70 transition hover:border-luxury-gold/60 hover:text-luxury-gold"
              >
                {h.label}
              </Link>
            ))}
          </div>
        </nav>

        <section className="px-7 py-12 lg:px-16">
          <div className="mx-auto max-w-[1312px]">
            {published.length === 0 ? (
              <div className="rounded-lg border border-luxury-bronze/30 bg-luxury-ink/40 p-12 text-center text-luxury-cream/60">
                아직 발행된 글이 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pagePosts.map((p) => (
                  <BlogCard
                    key={p.id}
                    post={p}
                    category={categoryMap.get(p.categoryId)}
                    metrics={viewMetrics?.[p.slug]}
                  />
                ))}
              </div>
            )}
            <BlogPagination current={page} totalPages={totalPages} basePath="/blog" />
          </div>
        </section>
      </main>
    </>
  );
}
