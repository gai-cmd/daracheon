/**
 * SPEC-20261215-ko-admin-gate — the Korean site is visible only to signed-in admins.
 * A visitor without an admin session who opens a Korean page is sent to the matching
 * Japanese page (or the /ja home when there is none). The Japanese site stays public.
 *
 * Pure path logic, used by src/middleware.ts. Returns null for paths that are not gated.
 */

// Paths that must stay reachable without an admin session: the Japanese site, auth and
// admin login, every API (forms, crons, partner, backups), physical-product QR and
// authenticity links, partner and console portals, and crawler/feed files.
const OPEN_PREFIXES = [
  '/ja',
  '/admin',
  '/api',
  '/partner',
  '/console',
  '/thesis',
  '/ai-tools',
  '/ai-services',
  '/workshop',
  '/q/',
  '/scan/',
  '/auth/',
  '/review/',
  '/edition/',
  '/_next',
  '/_vercel',
  '/.well-known',
];

// Top-level sections that exist under /ja (src/app/ja/*). A gated path whose first
// segment is one of these goes to that /ja section's top page.
const JA_SECTIONS = new Set([
  'about-agarwood',
  'agarwood-benefits',
  'agarwood-edition',
  'agarwood-hwan',
  'agarwood-oil',
  'agarwood-tea',
  'blog',
  'brand-story',
  'company',
  'guide',
  'home-shopping',
  'image-license',
  'media',
  'naver-live',
  'privacy',
  'products',
  'reviews',
  'showroom',
  'terms',
  'videos',
  'vietnam-agarwood',
]);

function isOpen(path: string): boolean {
  return OPEN_PREFIXES.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)));
}

/** Where a visitor without an admin session goes, or null when the path is not a gated Korean page. */
export function koGateTarget(pathname: string): string | null {
  const path = pathname.toLowerCase();
  if (isOpen(path)) return null;
  const last = path.split('/').pop() ?? '';
  if (last.includes('.')) return null; // files: robots.txt, sitemap.xml, rss.xml, llms.txt, icons, assets
  const first = path.split('/').filter(Boolean)[0];
  if (first && JA_SECTIONS.has(first)) return `/ja/${first}`;
  return '/ja';
}
