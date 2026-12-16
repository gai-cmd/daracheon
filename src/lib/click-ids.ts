/**
 * SPEC-20261216-thumb-clicks: turn a click content_id (`<locale>:<surface>:...`) into words and
 * a link for the admin click list. Ids are written in ClickStat/data-track-id call sites.
 */

export type ClickLocale = 'ko' | 'ja';

export interface ClickIdInfo {
  locale: ClickLocale | null;
  /** Group key, e.g. 'product', 'post', 'feed'. */
  surface: string;
  /** Where on the site, in Korean (admin screen language). */
  surfaceLabel: string;
  /** The item: slug, video id, scene name, … */
  item: string;
  /** Which part of the item, if any (e.g. '대표 이미지', '본문 3번째 이미지'). */
  part: string;
  /** Page or video to open, when it can be derived from the id. */
  href: string | null;
}

/** Surfaces in the order the admin filter lists them. */
export const SURFACE_LABELS: Record<string, string> = {
  'naver-live': '네이버 라이브',
  feed: '홈 · 새로 올라온 소식',
  'home-yt': '홈 · 유튜브',
  'home-ch': '홈 · 공식 채널 영상',
  'home-ig': '홈 · 인스타그램',
  'home-prod': '홈 · 대표 제품',
  products: '제품 목록',
  product: '제품 상세',
  'product-related': '제품 상세 · 관련 제품',
  blog: '블로그 목록',
  post: '블로그 글',
  'post-rail': '블로그 글 · 사이드 목록',
  videos: '영상 모음',
  'media-video': '미디어 · 영상',
  'media-field': '미디어 · 현장 일지',
  'media-item': '미디어 상세',
  'media-related': '미디어 상세 · 관련 미디어',
};

const yt = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

export function describeClickId(id: string): ClickIdInfo {
  const [loc, ...rest] = id.split(':');
  const locale: ClickLocale | null = loc === 'ko' || loc === 'ja' ? loc : null;
  const pre = locale === 'ja' ? '/ja' : '';
  const out = (surface: string, item: string, part = '', href: string | null = null): ClickIdInfo => ({
    locale,
    surface,
    surfaceLabel: SURFACE_LABELS[surface] ?? surface,
    item,
    part,
    href,
  });
  if (!locale) return out('기타', id);
  const [s, a = '', ...tail] = rest;
  const b = tail.join(':');
  switch (s) {
    case 'naver-live':
      return a === 'film'
        ? out('naver-live', '대표 영상', '', `${pre}/naver-live`)
        : out('naver-live', b || a, '장면', `${pre}/naver-live`);
    case 'feed':
      return a === 'yt' ? out('feed', b, '유튜브', yt(b)) : out('feed', b, '블로그', `${pre}/blog/${b}`);
    case 'home':
      if (a === 'yt') return out('home-yt', b, '', yt(b));
      if (a === 'ch') return out('home-ch', b, '', yt(b));
      if (a === 'prod') return out('home-prod', b, '', `${pre}/products/${b}`);
      return out('home-ig', b);
    case 'products':
      return out('products', a, '', `${pre}/products/${a}`);
    case 'product': {
      const part = tail[0] === 'main' ? '대표 이미지' : tail[0] === 'img' ? `갤러리 ${tail[1] ?? ''}번` : b;
      return out('product', a, part, `${pre}/products/${a}`);
    }
    case 'product-related':
      return out('product-related', a, '', `${pre}/products/${a}`);
    case 'blog':
      return out('blog', a, '', `${pre}/blog/${a}`);
    case 'post': {
      const part = tail[0] === 'cover' ? '커버' : tail[0] === 'body' ? `본문 ${tail[1] ?? ''}번째 이미지` : b;
      return out('post', a, part, `${pre}/blog/${a}`);
    }
    case 'post-rail':
      return out('post-rail', a, '', `${pre}/blog/${a}`);
    case 'videos':
      return out('videos', a, '', yt(a));
    case 'media':
      return a === 'field' ? out('media-field', b) : out('media-video', b);
    case 'media-item':
    case 'media-related':
      return out(s, [a, ...tail].join(':'));
    default:
      return out(s ?? '기타', [a, ...tail].filter(Boolean).join(':'));
  }
}
