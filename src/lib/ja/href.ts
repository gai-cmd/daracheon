// 일본어판 내부 링크 변환. 번역된 경로는 /ja 아래로, 그 외(API·정적 자산·외부 URL·미번역 경로)는 그대로 둔다.
export const JA_PREFIX = '/ja';

// /ja 아래에 일본어판이 있는 경로(접두사 일치).
const JA_ROUTES = [
  '/about-agarwood',
  '/agarwood-benefits',
  '/agarwood-edition',
  '/agarwood-hwan',
  '/agarwood-oil',
  '/agarwood-tea',
  '/blog',
  '/brand-story',
  '/company',
  '/guide',
  '/home-shopping',
  '/image-license',
  '/media',
  '/naver-live',
  '/privacy',
  '/process',
  '/products',
  '/reviews',
  '/showroom',
  '/terms',
  '/videos',
  '/vietnam-agarwood',
];

export function isJaPath(pathname: string | null | undefined): boolean {
  return !!pathname && (pathname === JA_PREFIX || pathname.startsWith(`${JA_PREFIX}/`));
}

export function jaHref(href: string): string {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return href;
  if (isJaPath(href)) return href;
  if (href === '/' ) return JA_PREFIX;
  if (href.startsWith('/#') || href.startsWith('/?')) return `${JA_PREFIX}${href.slice(1)}`;
  const path = href.split(/[?#]/)[0];
  const translated = JA_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));
  return translated ? `${JA_PREFIX}${href}` : href;
}
