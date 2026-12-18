import postgres from 'postgres';
import { unstable_cache } from 'next/cache';
import {
  BLOG_CATEGORIES_FILE,
  BLOG_POSTS_FILE,
  type BlogCategory,
  type BlogPost,
} from '@/types/blog';
import { readDataUncached, readDataForWrite, readDataSafe, writeDataMerged } from '@/lib/db';

/**
 * Blog storage layer — Neon Postgres primary, Vercel Blob fallback.
 *
 * 2026-08-10 결정: 블로그는 "계속 쌓이는" 유일한 컬렉션이라 Neon((Gai) org,
 * zoellife 프로젝트, 싱가포르)으로 이전한다. 나머지 컬렉션은 Blob 유지.
 *
 * 계약:
 *  - DATABASE_URL 이 설정되면 Neon 이 단일 진실 원천.
 *  - 미설정이면 기존 Blob JSON(blogPosts/blogCategories)으로 폴백 — 배포 순서가
 *    꼬여도 사이트가 죽지 않는다. 폴백 상태는 /admin/diagnosis 의 DATABASE_URL
 *    항목으로 관측 가능.
 *  - 함수 시그니처는 기존 배열 기반 라우트 로직에 맞춘다. 쓰기는 upsertIds /
 *    removedIds 힌트를 받아 바뀐 행만 만진다(전량 재작성 금지 — 이전의 이유).
 *
 * ⚠️ 비밀값 하드코딩 금지: 연결 문자열은 process.env.DATABASE_URL 로만 주입.
 *    폴백 리터럴을 절대 넣지 말 것 (2026-07-10 prefix 노출 사고 교훈).
 */

declare global {
  // eslint-disable-next-line no-var
  var __blog_sql: ReturnType<typeof postgres> | undefined;
}

export function isNeonEnabled(): boolean {
  return !!process.env.DATABASE_URL;
}

function sql() {
  if (!globalThis.__blog_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    globalThis.__blog_sql = postgres(url, {
      ssl: local ? false : 'require',
      prepare: false,
      max: 3,
      // Neon scale-to-zero 는 커넥션이 아니라 쿼리 활동으로 판단하므로
      // idle_timeout 은 비용에 영향 없음 — 서버리스 커넥션 회수용으로만 짧게.
      idle_timeout: 20,
      // Give up on a connect after 10 s (library default 30 s) so a stuck attempt is retried below instead of holding the request.
      connect_timeout: 10,
    });
  }
  return globalThis.__blog_sql;
}

// Neon occasionally drops a connect from Vercel (CONNECT_TIMEOUT / ECONNRESET in the runtime errors, 2026-11..12), and a woken
// scale-to-zero compute can refuse the first attempt. Public reads retry once on a fresh client; anything else is not retried.
const CONNECTION_ERRORS = new Set(['CONNECT_TIMEOUT', 'CONNECTION_CLOSED', 'CONNECTION_ENDED', 'CONNECTION_DESTROYED',
  'ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EPIPE']);

function isConnectionError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' && CONNECTION_ERRORS.has(code);
}

async function withConnectionRetry<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (err) {
    if (!isConnectionError(err) || !isNeonEnabled()) throw err;
    console.warn('[blog:store] Neon connection failed, retrying once', (err as { code?: string }).code);
    const old = globalThis.__blog_sql;
    globalThis.__blog_sql = undefined;
    old?.end({ timeout: 1 }).catch(() => {});
    return read();
  }
}

/* ──────────────────────────── row mapping ──────────────────────────── */

interface PostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  content_json: unknown;
  cover_image: string | null;
  category_id: string;
  tags: string[];
  author: string;
  status: string;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  reading_time: number | null;
  seo: {
    seoTitle?: string;
    seoDescription?: string;
    seoKeywords?: string[];
    ogImage?: string;
    /** 바이라인 이메일 — 별도 컬럼 대신 seo jsonb 에 동승 (ALTER 마이그레이션 회피). */
    authorEmail?: string;
  } | null;
  reviewed: boolean;
  view_count: number;
}

interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  order: number;
  thumbnail: string | null;
  created_at: Date;
  updated_at: Date;
}

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : undefined);

/** 목록·사이드바용 글 — 본문(content·contentJson)을 뺀 나머지 필드. */
export type BlogPostListItem = Omit<BlogPost, 'content' | 'contentJson'>;

type PostListRow = Omit<PostRow, 'content' | 'content_json'>;

function rowToPost(r: PostRow): BlogPost {
  return {
    ...rowToListItem(r),
    content: r.content,
    contentJson: r.content_json ?? undefined,
  };
}

function rowToListItem(r: PostListRow): BlogPostListItem {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    coverImage: r.cover_image ?? undefined,
    categoryId: r.category_id,
    tags: r.tags ?? [],
    author: r.author,
    authorEmail: r.seo?.authorEmail,
    status: r.status === 'published' ? 'published' : 'draft',
    publishedAt: iso(r.published_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
    readingTime: r.reading_time ?? undefined,
    seoTitle: r.seo?.seoTitle,
    seoDescription: r.seo?.seoDescription,
    seoKeywords: r.seo?.seoKeywords,
    ogImage: r.seo?.ogImage,
    reviewed: r.reviewed,
    viewCount: r.view_count,
  };
}

function rowToCategory(r: CategoryRow): BlogCategory {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? undefined,
    order: r.order,
    thumbnail: r.thumbnail ?? undefined,
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  };
}

function postSeo(p: BlogPost) {
  const seo: Record<string, unknown> = {};
  if (p.seoTitle) seo.seoTitle = p.seoTitle;
  if (p.seoDescription) seo.seoDescription = p.seoDescription;
  if (p.seoKeywords?.length) seo.seoKeywords = p.seoKeywords;
  if (p.ogImage) seo.ogImage = p.ogImage;
  // authorEmail 은 프로덕션 Neon 테이블에 ALTER 실행 창구가 없어 컬럼 대신 jsonb 동승.
  if (p.authorEmail) seo.authorEmail = p.authorEmail;
  return Object.keys(seo).length ? seo : null;
}

async function upsertPostRows(posts: BlogPost[]) {
  const s = sql();
  for (const p of posts) {
    await s`
      INSERT INTO blog_posts (
        id, slug, title, excerpt, content, content_json, cover_image, category_id,
        tags, author, status, published_at, created_at, updated_at, reading_time,
        seo, reviewed, view_count
      ) VALUES (
        ${p.id}, ${p.slug}, ${p.title}, ${p.excerpt}, ${p.content},
        ${p.contentJson === undefined ? null : s.json(p.contentJson as never)},
        ${p.coverImage ?? null}, ${p.categoryId}, ${p.tags}, ${p.author}, ${p.status},
        ${p.publishedAt ?? null}, ${p.createdAt}, ${p.updatedAt}, ${p.readingTime ?? null},
        ${s.json(postSeo(p) as never)}, ${p.reviewed ?? false}, ${p.viewCount ?? 0}
      )
      ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug, title = EXCLUDED.title, excerpt = EXCLUDED.excerpt,
        content = EXCLUDED.content, content_json = EXCLUDED.content_json,
        cover_image = EXCLUDED.cover_image, category_id = EXCLUDED.category_id,
        tags = EXCLUDED.tags, author = EXCLUDED.author, status = EXCLUDED.status,
        published_at = EXCLUDED.published_at, updated_at = EXCLUDED.updated_at,
        reading_time = EXCLUDED.reading_time, seo = EXCLUDED.seo,
        reviewed = EXCLUDED.reviewed, view_count = EXCLUDED.view_count
    `;
  }
}

async function upsertCategoryRows(cats: BlogCategory[]) {
  const s = sql();
  for (const c of cats) {
    await s`
      INSERT INTO blog_categories (id, name, description, "order", thumbnail, created_at, updated_at)
      VALUES (${c.id}, ${c.name}, ${c.description ?? null}, ${c.order}, ${c.thumbnail ?? null},
              ${c.createdAt}, ${c.updatedAt})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, description = EXCLUDED.description, "order" = EXCLUDED."order",
        thumbnail = EXCLUDED.thumbnail, updated_at = EXCLUDED.updated_at
    `;
  }
}

/* ──────────────────────────── public API ──────────────────────────── */

export interface BlogWriteHints {
  /** 새로 추가되거나 내용이 바뀐 항목의 id — Neon 은 이 행들만 upsert 한다. */
  upsertIds?: string[];
  /** 삭제된 항목의 id — Neon 은 DELETE, Blob 은 removedIds 로 전달. */
  removedIds?: string[];
}

/** 어드민용 전체 목록 (draft 포함, 캐시 없음). */
export async function readPosts(): Promise<BlogPost[]> {
  if (!isNeonEnabled()) return readDataUncached<BlogPost>(BLOG_POSTS_FILE);
  const rows = await sql()<PostRow[]>`SELECT * FROM blog_posts ORDER BY updated_at DESC`;
  return rows.map(rowToPost);
}

/** 어드민 쓰기 직전 읽기 — Blob 폴백에선 시드 오염 방지용 ForWrite 경로. */
export async function readPostsForWrite(): Promise<BlogPost[]> {
  if (!isNeonEnabled()) return readDataForWrite<BlogPost>(BLOG_POSTS_FILE);
  return readPosts();
}

/** 공개 페이지용 — Blob 폴백에선 3단계 안전망(readDataSafe)을 태운다. */
export async function readPostsSafe(): Promise<BlogPost[]> {
  if (!isNeonEnabled()) return readDataSafe<BlogPost>(BLOG_POSTS_FILE);
  try {
    return await withConnectionRetry(() => readPosts());
  } catch (err) {
    console.error('[blog:store] Neon read failed on public path', err);
    return [];
  }
}

/** 메인 블로그 타일용 요약 — 타일이 쓰는 필드만 담는다. */
export type BlogPostSummary = Pick<BlogPost, 'slug' | 'title' | 'publishedAt' | 'createdAt' | 'coverImage'>;

interface PostSummaryRow {
  slug: string;
  title: string;
  cover_image: string | null;
  published_at: Date | null;
  created_at: Date;
}

async function readLatestPublishedPosts(limit: number): Promise<BlogPostSummary[]> {
  if (!isNeonEnabled()) {
    // Blob 폴백은 전체 목록 한 번 읽기뿐이라 기존 안전망 읽기를 그대로 쓴다.
    const posts = await readPostsSafe();
    return posts
      .filter((p) => p.status === 'published')
      .sort((a, b) => (b.publishedAt ?? b.createdAt ?? '').localeCompare(a.publishedAt ?? a.createdAt ?? ''))
      .slice(0, limit)
      .map((p) => ({ slug: p.slug, title: p.title, publishedAt: p.publishedAt, createdAt: p.createdAt, coverImage: p.coverImage }));
  }
  // 본문(content·content_json)은 읽지 않는다. 정렬은 /blog 와 같다 — 발행일, 없으면 작성일.
  const rows = await sql()<PostSummaryRow[]>`
    SELECT slug, title, cover_image, published_at, created_at FROM blog_posts
    WHERE status = 'published'
    ORDER BY COALESCE(published_at, created_at) DESC
    LIMIT ${limit}
  `;
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    publishedAt: iso(r.published_at),
    createdAt: iso(r.created_at)!,
    coverImage: r.cover_image ?? undefined,
  }));
}

/**
 * 메인 블로그 타일 캐시 태그 — 어드민 글 저장·삭제 시 revalidateTag 로 즉시 비운다.
 * 캐시가 없으면 콜드 연결(서울 함수 → 싱가포르 Neon)이 2초를 넘겨 타일이 빠지는 일이
 * 매 콜드 요청마다 생긴다(2026-09-29 로컬 첫 요청에서 재현).
 */
export const BLOG_LATEST_TAG = 'blog:latest';

// Public blog cache lifetime (2026-12-18, was 300 s). Admin saves clear it at once through BLOG_LATEST_TAG, so the TTL only bounds
// writes that skip the admin (direct DB edits, view_count). 5 minutes per slug kept crawler traffic reaching Neon every few
// minutes, so its compute never scaled to zero; an hour lets it rest between bursts.
const BLOG_PUBLIC_TTL = 3600;

// 실패(throw)는 캐시되지 않고, 제한 시간에 걸려도 조회 자체는 끝까지 돌아 다음 요청용 캐시를 채운다.
const readLatestPublishedPostsCached = unstable_cache(
  (limit: number) => withConnectionRetry(() => readLatestPublishedPosts(limit)),
  ['blog-latest-published-v2'],
  { revalidate: BLOG_PUBLIC_TTL, tags: [BLOG_LATEST_TAG] },
);

/**
 * 공개 메인 블로그 타일 — 발행된 최신 글 limit 개.
 * 절대 던지지 않고, timeoutMs 안에 답이 없으면 [] 로 끝낸다(느린 Neon 이 메인을 붙잡지 않게).
 */
export async function readLatestPublishedPostsSafe(limit = 3, timeoutMs = 2000): Promise<BlogPostSummary[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<BlogPostSummary[]>((resolve) => {
    timer = setTimeout(() => {
      console.error(`[blog:store] latest posts read timed out after ${timeoutMs}ms on public path`);
      resolve([]);
    }, timeoutMs);
  });
  try {
    return await Promise.race([readLatestPublishedPostsCached(limit), timeout]);
  } catch (err) {
    console.error('[blog:store] latest posts read failed on public path', err);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/* ──────────────────── 공개 블로그 경로용 캐시 읽기 ────────────────────
 * 글·목록·카테고리 페이지가 요청마다 blog_posts 전체(본문 포함)를 읽지 않도록
 * (1) 본문을 뺀 발행 글 목록, (2) 슬러그로 찾는 발행 글 한 건, (3) 카테고리 목록을
 * 따로 읽어 캐시한다. 태그는 어드민 글·카테고리 저장이 비우는 BLOG_LATEST_TAG 를 같이 쓰고,
 * 어드민을 거치지 않은 DB 쓰기도 반영되도록 TTL 을 유한하게 둔다.
 * 캐시 함수 안의 읽기는 실패 시 던진다 — 던진 결과는 캐시되지 않으므로 빈 목록이 굳지 않는다.
 * 전체 테이블을 한 항목으로 캐시하지 않는다(데이터 캐시 항목 2MB 제한).
 */

/** 발행 글 목록(본문 제외, 최신순). 캐시 없음, 실패 시 던진다. */
export async function readPublishedPostList(): Promise<BlogPostListItem[]> {
  if (!isNeonEnabled()) {
    const posts = await readDataSafe<BlogPost>(BLOG_POSTS_FILE);
    return posts
      .filter((p) => p.status === 'published')
      .sort((a, b) => (b.publishedAt ?? b.createdAt ?? '').localeCompare(a.publishedAt ?? a.createdAt ?? ''))
      .map((p) => {
        const rest: Partial<BlogPost> = { ...p };
        delete rest.content;
        delete rest.contentJson;
        return rest as BlogPostListItem;
      });
  }
  const rows = await sql()<PostListRow[]>`
    SELECT id, slug, title, excerpt, cover_image, category_id, tags, author, status,
           published_at, created_at, updated_at, reading_time, seo, reviewed, view_count
    FROM blog_posts
    WHERE status = 'published'
    ORDER BY COALESCE(published_at, created_at) DESC
  `;
  return rows.map(rowToListItem);
}

/** 슬러그로 찾는 발행 글 한 건(본문 포함, 에디터용 content_json 제외). 캐시 없음, 실패 시 던진다. */
async function readPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  if (!isNeonEnabled()) {
    const posts = await readDataSafe<BlogPost>(BLOG_POSTS_FILE);
    return posts.find((p) => p.slug === slug && p.status === 'published') ?? null;
  }
  const rows = await sql()<Omit<PostRow, 'content_json'>[]>`
    SELECT id, slug, title, excerpt, content, cover_image, category_id, tags, author, status,
           published_at, created_at, updated_at, reading_time, seo, reviewed, view_count
    FROM blog_posts
    WHERE slug = ${slug} AND status = 'published'
    LIMIT 1
  `;
  return rows[0] ? rowToPost({ ...rows[0], content_json: null }) : null;
}

const readPublishedPostListCached = unstable_cache(
  () => withConnectionRetry(() => readPublishedPostList()),
  ['blog-published-list'],
  { revalidate: BLOG_PUBLIC_TTL, tags: [BLOG_LATEST_TAG] },
);

const readPublishedPostBySlugCached = unstable_cache(
  (slug: string) => withConnectionRetry(() => readPublishedPostBySlug(slug)),
  ['blog-published-post'],
  { revalidate: BLOG_PUBLIC_TTL, tags: [BLOG_LATEST_TAG] },
);

const readCategoriesCached = unstable_cache(
  () => withConnectionRetry(() => readCategories()),
  ['blog-categories'],
  { revalidate: BLOG_PUBLIC_TTL, tags: [BLOG_LATEST_TAG] },
);

/**
 * 공개 글 페이지용 — 발행 글 한 건. 없는 슬러그는 null, 읽기 실패는 던진다.
 * (실패를 null 로 삼키면 살아 있는 글이 404 로 나가 검색엔진이 '삭제됨'으로 읽는다.)
 */
export async function readPublishedPost(slug: string): Promise<BlogPost | null> {
  return readPublishedPostBySlugCached(slug);
}

/** 공개 목록·사이드바용 — 발행 글 목록(본문 제외). 실패하면 [] (던지지 않는다). */
export async function readPublishedPostListSafe(): Promise<BlogPostListItem[]> {
  try {
    return await readPublishedPostListCached();
  } catch (err) {
    console.error('[blog:store] published list read failed on public path', err);
    return [];
  }
}

/** 공개 페이지용 카테고리 목록(캐시). 실패하면 [] (던지지 않는다). */
export async function readCategoriesCachedSafe(): Promise<BlogCategory[]> {
  try {
    return await readCategoriesCached();
  } catch (err) {
    console.error('[blog:store] categories read failed on public path', err);
    return [];
  }
}

export async function writePosts(posts: BlogPost[], hints: BlogWriteHints = {}): Promise<void> {
  if (!isNeonEnabled()) {
    await writeDataMerged(BLOG_POSTS_FILE, posts, { removedIds: hints.removedIds });
    return;
  }
  const s = sql();
  if (hints.removedIds?.length) {
    await s`DELETE FROM blog_posts WHERE id IN ${s(hints.removedIds)}`;
  }
  const targets = hints.upsertIds
    ? posts.filter((p) => hints.upsertIds!.includes(p.id))
    : posts; // 힌트 없으면 전량 upsert (마이그레이션·복원 경로)
  await upsertPostRows(targets);
}

export async function readCategories(): Promise<BlogCategory[]> {
  if (!isNeonEnabled()) return readDataUncached<BlogCategory>(BLOG_CATEGORIES_FILE);
  const rows = await sql()<CategoryRow[]>`SELECT * FROM blog_categories ORDER BY "order" ASC`;
  return rows.map(rowToCategory);
}

export async function readCategoriesForWrite(): Promise<BlogCategory[]> {
  if (!isNeonEnabled()) return readDataForWrite<BlogCategory>(BLOG_CATEGORIES_FILE);
  return readCategories();
}

export async function readCategoriesSafe(): Promise<BlogCategory[]> {
  if (!isNeonEnabled()) return readDataSafe<BlogCategory>(BLOG_CATEGORIES_FILE);
  try {
    return await withConnectionRetry(() => readCategories());
  } catch (err) {
    console.error('[blog:store] Neon read failed on public path', err);
    return [];
  }
}

export async function writeCategories(
  cats: BlogCategory[],
  hints: BlogWriteHints = {}
): Promise<void> {
  if (!isNeonEnabled()) {
    await writeDataMerged(BLOG_CATEGORIES_FILE, cats, { removedIds: hints.removedIds });
    return;
  }
  const s = sql();
  if (hints.removedIds?.length) {
    await s`DELETE FROM blog_categories WHERE id IN ${s(hints.removedIds)}`;
  }
  const targets = hints.upsertIds
    ? cats.filter((c) => hints.upsertIds!.includes(c.id))
    : cats;
  await upsertCategoryRows(targets);
}

/** 백업 스냅샷용 덤프 — daily-backup 이 Neon 데이터도 Tier1~3 에 싣기 위해 사용. */
export async function dumpBlogForBackup(): Promise<{
  blogPosts: BlogPost[];
  blogCategories: BlogCategory[];
} | null> {
  if (!isNeonEnabled()) return null; // Blob 폴백 시엔 기존 스냅샷 경로가 이미 커버
  const [blogPosts, blogCategories] = await Promise.all([readPosts(), readCategories()]);
  return { blogPosts, blogCategories };
}

/** 스키마 보장 — 마이그레이션 스크립트와 어드민 프로브가 호출. 멱등. */
export async function ensureBlogSchema(): Promise<void> {
  const s = sql();
  await s`
    CREATE TABLE IF NOT EXISTS blog_categories (
      id          text PRIMARY KEY,
      name        text NOT NULL,
      description text,
      "order"     int  NOT NULL DEFAULT 0,
      thumbnail   text,
      created_at  timestamptz NOT NULL,
      updated_at  timestamptz NOT NULL
    )
  `;
  await s`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id           text PRIMARY KEY,
      slug         text NOT NULL UNIQUE,
      title        text NOT NULL,
      excerpt      text NOT NULL DEFAULT '',
      content      text NOT NULL,
      content_json jsonb,
      cover_image  text,
      category_id  text NOT NULL REFERENCES blog_categories(id),
      tags         text[] NOT NULL DEFAULT '{}',
      author       text NOT NULL DEFAULT '',
      status       text NOT NULL CHECK (status IN ('draft','published')),
      published_at timestamptz,
      created_at   timestamptz NOT NULL,
      updated_at   timestamptz NOT NULL,
      reading_time int,
      seo          jsonb,
      reviewed     boolean NOT NULL DEFAULT false,
      view_count   int NOT NULL DEFAULT 0
    )
  `;
  await s`CREATE INDEX IF NOT EXISTS blog_posts_pub_idx ON blog_posts (status, published_at DESC)`;
  await s`CREATE INDEX IF NOT EXISTS blog_posts_cat_idx ON blog_posts (category_id)`;
}
