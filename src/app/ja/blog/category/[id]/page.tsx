import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/ui/JsonLd';
import { readJaList } from '@/lib/ja/data';
import { type BlogCategory, type BlogPost } from '@/types/blog';
import { categoryOgImage } from '@/lib/blog/post-seo';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';
import BlogCard, { blogCardMetrics } from '../../_components/BlogCard';
import BlogPagination, { parseBlogPage } from '../../_components/BlogPagination';
import { categoryMetaDescriptionJa, JA_BRAND_SUFFIX, JA_SITE_NAME } from '../../_lib/blog-ja';

const SITE_URL = 'https://zoellife.com';
const POSTS_PER_PAGE = 24;

export const dynamic = 'force-dynamic';

const getPosts = () => readJaList<BlogPost>('blogPosts');
const getCategories = () => readJaList<BlogCategory>('blogCategories');

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const page = parseBlogPage((await searchParams).page);
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const category = categories.find((c) => c.id === id);
  if (!category) {
    return { title: { absolute: `カテゴリが見つかりません — 大羅天ブログ${JA_BRAND_SUFFIX}` } };
  }
  const isEmpty =
    posts.length > 0 && !posts.some((p) => p.status === 'published' && p.categoryId === id);
  const pageSuffix = page > 1 ? ` — ${page}ページ目` : '';
  const base = `${SITE_URL}/ja/blog/category/${category.id}`;
  const canonical = page > 1 ? `${base}?page=${page}` : base;
  const title = `${category.name} — 大羅天ブログ${pageSuffix}`;
  const recentTitles = posts
    .filter((p) => p.status === 'published' && p.categoryId === id)
    .sort((a, b) =>
      (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)
    )
    .slice(0, 5)
    .map((p) => p.title);
  const description = categoryMetaDescriptionJa(category, recentTitles);
  return {
    title: { absolute: `${title}${JA_BRAND_SUFFIX}` },
    description,
    alternates: withHreflang(canonical),
    ...(isEmpty ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: JA_SITE_NAME,
      locale: 'ja_JP',
      title,
      description,
      images: [categoryOgImage(posts, id)],
    },
  };
}

export default async function JaBlogCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const page = parseBlogPage((await searchParams).page);
  const [posts, categories, pageMetrics] = await Promise.all([
    getPosts(),
    getCategories(),
    getJaPageMetrics(),
  ]);
  const category = categories.find((c) => c.id === id);
  if (!category) notFound();

  const filtered = posts
    .filter((p) => p.status === 'published' && p.categoryId === id)
    .sort((a, b) =>
      (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)
    );

  const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
  if (page > totalPages) notFound();
  const pagePosts = filtered.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const viewMetrics = blogCardMetrics(pagePosts, pageMetrics);

  const usedCategoryIds = new Set(
    posts.filter((p) => p.status === 'published').map((p) => p.categoryId)
  );
  const sortedCategories = [...categories]
    .filter((c) => usedCategoryIds.size === 0 || c.id === category.id || usedCategoryIds.has(c.id))
    .sort((a, b) => a.order - b.order);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
      { '@type': 'ListItem', position: 2, name: 'ブログ', item: `${SITE_URL}/ja/blog` },
      {
        '@type': 'ListItem',
        position: 3,
        name: category.name,
        item: `${SITE_URL}/ja/blog/category/${category.id}`,
      },
    ],
  };

  const pageUrl =
    page > 1
      ? `${SITE_URL}/ja/blog/category/${category.id}?page=${page}`
      : `${SITE_URL}/ja/blog/category/${category.id}`;
  const collection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${pageUrl}#page`,
    name: category.name,
    url: pageUrl,
    ...(category.description ? { description: category.description } : {}),
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: filtered.length,
      itemListElement: pagePosts.map((p, i) => ({
        '@type': 'ListItem',
        position: (page - 1) * POSTS_PER_PAGE + i + 1,
        name: p.title,
        url: `${SITE_URL}/ja/blog/${p.slug}`,
      })),
    },
  };

  return (
    <>
      {pagePosts.length > 0 && <JsonLd data={collection} />}
      <JsonLd data={breadcrumb} />
      <main className="min-h-screen bg-luxury-black text-luxury-cream">
        <section className="border-b border-luxury-bronze/20 px-7 py-16 lg:px-16 md:py-20">
          <div className="mx-auto max-w-[1312px]">
            <Link href="/ja/blog" className="text-xs uppercase tracking-[0.3em] text-luxury-gold">
              ← ブログ
            </Link>
            <h1 className="mt-3 text-3xl font-semibold md:text-4xl">{category.name}</h1>
            {category.description && (
              <p className="mt-3 max-w-2xl text-sm text-luxury-cream/70">{category.description}</p>
            )}
          </div>
        </section>

        <nav className="border-b border-luxury-bronze/20 px-7 py-4 lg:px-16">
          <div className="mx-auto flex max-w-[1312px] flex-wrap items-center gap-2">
            <Link
              href="/ja/blog"
              className="rounded-full border border-luxury-bronze/40 px-3 py-1 text-xs text-luxury-cream/70 transition hover:border-luxury-gold/60 hover:text-luxury-gold"
            >
              すべて
            </Link>
            {sortedCategories.map((c) => (
              <Link
                key={c.id}
                href={`/ja/blog/category/${c.id}`}
                className={[
                  'rounded-full border px-3 py-1 text-xs transition',
                  c.id === category.id
                    ? 'border-luxury-gold/60 bg-luxury-gold/10 text-luxury-gold'
                    : 'border-luxury-bronze/40 text-luxury-cream/70 hover:border-luxury-gold/60 hover:text-luxury-gold',
                ].join(' ')}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </nav>

        <section className="px-7 py-12 lg:px-16">
          <div className="mx-auto max-w-[1312px]">
            {filtered.length === 0 ? (
              <div className="rounded-lg border border-luxury-bronze/30 bg-luxury-ink/40 p-12 text-center text-luxury-cream/60">
                このカテゴリにはまだ記事がありません。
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
            <BlogPagination
              current={page}
              totalPages={totalPages}
              basePath={`/ja/blog/category/${category.id}`}
            />
          </div>
        </section>
      </main>
    </>
  );
}
