import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/ui/JsonLd';
import { readDataSafe } from '@/lib/db';
import { readJaList } from '@/lib/ja/data';
import type { AdminUser } from '@/lib/admin-users';
import { authorDisplayName } from '@/lib/blog/post-seo';
import { type BlogCategory, type BlogPost } from '@/types/blog';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import BlogCard, { blogCardMetrics } from './_components/BlogCard';
import BlogPagination, { parseBlogPage } from './_components/BlogPagination';
import { BLOG_INDEX_HUBS_JA, isBrandAuthorJa, JA_BRAND_SUFFIX, JA_SITE_NAME } from './_lib/blog-ja';

const SITE_URL = 'https://zoellife.com';
const absUrl = (u: string) => (u.startsWith('/') ? `${SITE_URL}${u}` : u);
const POSTS_PER_PAGE = 12;

export const dynamic = 'force-dynamic';

interface BlogSearchParams {
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ searchParams }: BlogSearchParams): Promise<Metadata> {
  const page = parseBlogPage((await searchParams).page);
  const canonical = page > 1 ? `${SITE_URL}/ja/blog?page=${page}` : `${SITE_URL}/ja/blog`;
  const pageSuffix = page > 1 ? ` — ${page}ページ目` : '';
  const title = `大羅天ブログ — 沈香のお話・農場の記録・沈香に関する研究資料${pageSuffix}`;
  return {
    title: { absolute: `${title}${JA_BRAND_SUFFIX}` },
    description:
      '大羅天 ZOEL LIFE の沈香ブログ（沈香コラム）。ベトナム・ハティンの直営農場の生産記録、沈香の効能と使い方、本物の沈香を見極めるための知識をまとめて公開しています。',
    keywords: ['大羅天 ブログ', 'ZOEL LIFE ブログ', '沈香 ブログ', '沈香 コラム', '沈香 効能', '沈香 農場', '沈香 知識'],
    alternates: withHreflang(canonical),
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: JA_SITE_NAME,
      locale: 'ja_JP',
      title,
      description: 'ベトナム・ハティン直営農場の記録・沈香の効能・本物の沈香を見極めるための知識。',
      images: ['/opengraph-image.jpg'],
    },
    twitter: {
      card: 'summary_large_image',
      title: '大羅天ブログ',
      description: '沈香のお話、農場の記録、沈香に関する研究資料。',
      images: ['/twitter-image.jpg'],
    },
  };
}

export default async function JaBlogListPage({ searchParams }: BlogSearchParams) {
  const page = parseBlogPage((await searchParams).page);
  const [posts, categories, pageMetrics] = await Promise.all([
    readJaList<BlogPost>('blogPosts'),
    readJaList<BlogCategory>('blogCategories'),
    getJaPageMetrics(),
  ]);

  const published = posts
    .filter((p) => p.status === 'published')
    .sort((a, b) =>
      (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)
    );

  const totalPages = Math.max(1, Math.ceil(published.length / POSTS_PER_PAGE));
  if (page > totalPages) notFound();
  const pagePosts = published.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const viewMetrics = blogCardMetrics(pagePosts, pageMetrics);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const usedCategoryIds = new Set(published.map((p) => p.categoryId));
  const sortedCategories = [...categories]
    .filter((c) => published.length === 0 || usedCategoryIds.has(c.id))
    .sort((a, b) => a.order - b.order);

  const admins =
    page === 1 && published.some((p) => p.authorEmail)
      ? await readDataSafe<AdminUser>('admin-users')
      : [];

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${SITE_URL}/ja/blog#blog`,
    name: '大羅天ブログ',
    url: `${SITE_URL}/ja/blog`,
    description: 'ベトナム・ハティン直営の沈香農場の記録・沈香の効能・本物の沈香を見極めるための知識。',
    inLanguage: 'ja-JP',
    publisher: { '@id': `${SITE_URL}/#organization` },
    blogPost: published.map((p) => {
      const authorName = authorDisplayName(p, admins);
      return {
        '@type': 'BlogPosting',
        headline: p.title,
        url: `${SITE_URL}/ja/blog/${p.slug}`,
        datePublished: p.publishedAt ?? p.createdAt,
        dateModified: p.updatedAt,
        inLanguage: 'ja-JP',
        author: isBrandAuthorJa(authorName)
          ? { '@id': `${SITE_URL}/#organization` }
          : {
              '@type': 'Person',
              name: authorName,
              worksFor: { '@id': `${SITE_URL}/#organization` },
            },
        image: p.coverImage ? absUrl(p.coverImage) : undefined,
      };
    }),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
      { '@type': 'ListItem', position: 2, name: 'ブログ', item: `${SITE_URL}/ja/blog` },
    ],
  };

  return (
    <>
      {page === 1 && <JsonLd data={blogJsonLd} />}
      <JsonLd data={breadcrumb} />

      <main className="min-h-screen bg-luxury-black text-luxury-cream">
        <section className="border-b border-luxury-bronze/20 px-7 py-16 lg:px-16 md:py-24">
          <div className="mx-auto max-w-[1312px]">
            <p className="text-xs uppercase tracking-[0.3em] text-luxury-gold">JOURNAL</p>
            <h1 className="mt-3 text-3xl font-semibold md:text-5xl">大羅天ブログ</h1>
            <p className="mt-3 max-w-2xl text-sm text-luxury-cream/70 md:text-base">
              ベトナム・ハティンの直営農場で積み重ねてきた記録、沈香の歴史と効能、そして本物の沈香とは何かを、
              コラムとして丁寧にお届けしています。
            </p>
          </div>
        </section>

        {sortedCategories.length > 0 && (
          <nav className="border-b border-luxury-bronze/20 px-7 py-4 lg:px-16">
            <div className="mx-auto flex max-w-[1312px] flex-wrap items-center gap-2">
              <Link
                href="/ja/blog"
                className="rounded-full border border-luxury-gold/60 bg-luxury-gold/10 px-3 py-1 text-xs text-luxury-gold"
              >
                すべて
              </Link>
              {sortedCategories.map((c) => (
                <Link
                  key={c.id}
                  href={`/ja/blog/category/${c.id}`}
                  className="rounded-full border border-luxury-bronze/40 px-3 py-1 text-xs text-luxury-cream/70 transition hover:border-luxury-gold/60 hover:text-luxury-gold"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </nav>
        )}

        <nav aria-label="関連トピック" className="border-b border-luxury-bronze/20 px-7 py-4 lg:px-16">
          <div className="mx-auto flex max-w-[1312px] flex-wrap items-center gap-2">
            <span className="text-xs text-luxury-gold">関連トピック</span>
            {BLOG_INDEX_HUBS_JA.map((h) => (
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
                まだ公開された記事はありません。
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pagePosts.map((p) => (
                  <BlogCard
                    key={p.id}
                    post={p}
                    category={categoryMap.get(p.categoryId)}
                    metrics={viewMetrics.get(p.slug)}
                  />
                ))}
              </div>
            )}
            <BlogPagination current={page} totalPages={totalPages} basePath="/ja/blog" />
          </div>
        </section>
      </main>
    </>
  );
}
