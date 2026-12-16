import Link from 'next/link';
import ClickStat from '@/components/analytics/ClickStat';
import type { BlogCategory } from '@/types/blog';
import type { BlogPostListItem } from '@/lib/blog/store';
import ViewBar, { type ViewBarProps } from '@/app/ja/_components/ViewBar';

interface BlogCardProps {
  // 카드는 본문을 쓰지 않는다 — 본문 없는 목록용 글도 받는다.
  post: BlogPostListItem;
  category?: BlogCategory;
  // GA4 지표가 있을 때만 넘긴다 (SPEC-20261216-ko-view-bar). 없으면 바를 그리지 않는다.
  metrics?: ViewBarProps;
}

export default function BlogCard({ post, category, metrics }: BlogCardProps) {
  const date = post.publishedAt ?? post.createdAt;
  return (
    <Link
      data-track-id={`ko:blog:${post.slug}`}
      href={`/blog/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-luxury-bronze/30 bg-luxury-ink/60 transition hover:border-luxury-gold/60"
    >
      {post.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.coverImage}
          alt={post.title}
          className="aspect-[16/9] w-full object-cover transition group-hover:scale-[1.02]"
          loading="lazy"
        />
      ) : (
        <div className="aspect-[16/9] w-full bg-gradient-to-br from-luxury-slate to-luxury-bronze/40" />
      )}
      {metrics && (
        <div className="px-5">
          <ViewBar {...metrics} locale="ko" />
        </div>
      )}
      <div className="px-5">
        <ClickStat id={`ko:blog:${post.slug}`} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-xs text-luxury-gold">
          {category && <span>{category.name}</span>}
          {category && <span className="opacity-40">·</span>}
          <time dateTime={date}>{new Date(date).toLocaleDateString('ko-KR')}</time>
          {post.readingTime && (
            <>
              <span className="opacity-40">·</span>
              <span>{post.readingTime}분 읽기</span>
            </>
          )}
        </div>
        <h3 className="line-clamp-2 text-lg font-semibold text-luxury-cream transition group-hover:text-luxury-gold">
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="line-clamp-3 text-sm text-luxury-cream/70">{post.excerpt}</p>
        )}
        {post.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1 pt-2">
            {post.tags.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-full border border-luxury-bronze/40 px-2 py-0.5 text-[11px] text-luxury-cream/60"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
