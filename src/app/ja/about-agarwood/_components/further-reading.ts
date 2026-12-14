import type { BlogPost } from '@/types/blog';
import { readJaList } from '@/lib/ja/data';
import { pickPostsBySlug } from '@/lib/blog/post-seo';
import type { FurtherReadingPost } from '@/lib/blog/further-reading';

/**
 * 일본어판 "더 읽어보기" — 고정 슬러그 목록을 일본어 블로그 스냅샷(src/content/ja/blogPosts.json)의
 * 제목으로 풀어 준다. 발행되지 않았거나 없는 슬러그는 빠진다(pickPostsBySlug). 절대 던지지 않는다.
 */
export async function readJaFurtherReading(slugs: readonly string[]): Promise<FurtherReadingPost[]> {
  try {
    const posts = await readJaList<Pick<BlogPost, 'slug' | 'title' | 'status'>>('blogPosts');
    return pickPostsBySlug(posts, slugs);
  } catch (err) {
    console.error('[ja/about-agarwood] further reading read failed', err);
    return [];
  }
}
