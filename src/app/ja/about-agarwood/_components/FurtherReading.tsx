import Link from 'next/link';
import story from '@/styles/zoel/story-page.module.css';
import styles from '@/components/seo/TopicHub.module.css';
import type { FurtherReadingPost } from '@/lib/blog/further-reading';
import { jaHref } from '@/lib/ja/href';
import ViewBar, { type ViewBarProps } from '../../_components/ViewBar';

/**
 * 일본어판 허브 하단 "더 읽어보기" — 원본 components/seo/FurtherReading 의 번역 사본. 목록이 비면 그리지 않는다.
 * viewBars(slug 별)가 있으면 카드마다 조회수 바를 단다.
 */
export default function FurtherReading({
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
              <Link href={jaHref(`/blog/${p.slug}`)} className={styles.relatedCard}>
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
