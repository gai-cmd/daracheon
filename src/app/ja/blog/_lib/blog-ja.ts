// 일본어판 블로그 전용 헬퍼 — 한국어 문자열을 내보내는 원본 헬퍼(post-seo·seo/image)의 번역 사본.
import type { BlogPost } from '@/types/blog';
import { imageObject, SITE_URL, type ImageObjectInput } from '@/lib/seo/image';
import { jaHref } from '@/lib/ja/href';
import type { TopicHubLink } from '@/lib/blog/post-seo';

/** 루트 layout 의 한국어 title.template 을 피하려고 일본어판은 브랜드 접미사를 직접 붙인다(absolute). */
export const JA_BRAND_SUFFIX = ' | 大羅天「眞」沈香';
export const JA_SITE_NAME = '大羅天 ZOEL LIFE';

/** YYYY年M月D日 — small-ICU 환경에서도 안전하게 직접 조립한다. */
export function formatJaDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function jaBlogTitle(post: Pick<BlogPost, 'title' | 'seoTitle'>): string {
  return post.seoTitle?.trim() || post.title;
}

/** <title> — 브랜드가 이미 들어 있으면 접미사를 붙이지 않는다. */
export function jaBlogMetaTitle(post: Pick<BlogPost, 'title' | 'seoTitle'>): { absolute: string } {
  const title = jaBlogTitle(post);
  return { absolute: title.includes('大羅天') ? title : `${title}${JA_BRAND_SUFFIX}` };
}

/** 작성자가 브랜드·법인명이면 Organization 으로 귀속. */
export function isBrandAuthorJa(name: string | undefined): boolean {
  return !name || /대라천|조엘|zoel|大羅天/i.test(name);
}

// 라벨 = 각 일본어 허브 페이지의 og:title.
const HUB_ABOUT: TopicHubLink = { href: '/ja/about-agarwood', label: '沈香とは？効能・学名・産地のまとめ' };
const HUB_VIETNAM: TopicHubLink = { href: '/ja/vietnam-agarwood', label: 'ベトナム沈香 — 歴史に残る産地・学名・直営農場' };
const HUB_BENEFITS: TopicHubLink = { href: '/ja/agarwood-benefits', label: '沈香の効能まとめ — 研究と伝統文献' };

const CATEGORY_HUBS: Record<string, TopicHubLink[]> = {
  'agarwood-science': [HUB_BENEFITS],
  'agarwood-life': [HUB_BENEFITS],
  'agarwood-basics': [HUB_ABOUT, HUB_VIETNAM],
  'real-agarwood': [HUB_ABOUT, HUB_VIETNAM],
  'daeracheon-farm': [HUB_VIETNAM],
  'agarwood-history': [HUB_ABOUT],
};

export function topicHubsForCategoryJa(categoryId: string): TopicHubLink[] {
  return CATEGORY_HUBS[categoryId] ?? [HUB_ABOUT];
}

export const BLOG_INDEX_HUBS_JA: TopicHubLink[] = [
  { href: '/ja/about-agarwood', label: '沈香とは' },
  { href: '/ja/vietnam-agarwood', label: 'ベトナム沈香' },
  { href: '/ja/agarwood-oil', label: '沈香オイル' },
  { href: '/ja/agarwood-benefits', label: '沈香の効能' },
  { href: '/ja/agarwood-hwan', label: '沈香丸' },
  { href: '/ja/agarwood-tea', label: '沈香茶' },
];

const CATEGORY_DESC_MIN = 40;
const CATEGORY_DESC_MAX = 100;

/** 카테고리 메타 설명(일본어) — 원본 categoryMetaDescription 과 같은 규칙. */
export function categoryMetaDescriptionJa(
  category: { name: string; description?: string },
  recentTitles: string[],
): string {
  const own = category.description?.trim();
  if (own && own.length >= CATEGORY_DESC_MIN) return own;
  const fallback = own || `大羅天ブログ「${category.name}」カテゴリの記事一覧です。`;
  const titles = recentTitles.map((t) => t.trim()).filter(Boolean);
  if (titles.length === 0) return fallback;

  const head = `大羅天ブログ「${category.name}」：`;
  const tail = 'などを取り上げています。';
  const picked: string[] = [];
  for (const t of titles) {
    const next = `${head}${[...picked, t].join('、')}${tail}`;
    if (Array.from(next).length > CATEGORY_DESC_MAX) break;
    picked.push(t);
  }
  if (picked.length === 0) {
    const room = CATEGORY_DESC_MAX - Array.from(head + tail).length - 1;
    picked.push(`${Array.from(titles[0]).slice(0, Math.max(0, room)).join('').trimEnd()}…`);
  }
  return `${head}${picked.join('、')}${tail}`;
}

/** ImageObject(일본어) — 원본 생성기 위에 언어·크레딧·저작권 표기만 바꾼다. */
export function imageObjectJa(input: ImageObjectInput): Record<string, unknown> {
  const licenseUrl = `${SITE_URL}/ja/image-license`;
  return {
    ...imageObject(input),
    inLanguage: 'ja-JP',
    creditText: input.creditText ?? JA_SITE_NAME,
    copyrightNotice: '© 株式会社 ZOEL LIFE（大羅天 ZOEL LIFE）',
    license: licenseUrl,
    acquireLicensePage: licenseUrl,
  };
}

/** 본문 HTML 의 내부 링크(href="/...")를 일본어판 경로로 바꾼다. */
export function rewriteInternalHrefs(html: string): string {
  return html.replace(/href=(["'])(\/[^"']*)\1/g, (_m, q: string, href: string) => `href=${q}${jaHref(href)}${q}`);
}

/** 참고 문헌 저자 표기 '외' → 'ほか'. */
export function jaAuthors(authors: string): string {
  return authors.replace(/\s외$/, ' ほか');
}
