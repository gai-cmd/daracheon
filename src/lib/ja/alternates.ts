import type { Metadata } from 'next';
import { JA_PREFIX, isJaPath } from './href';
import { japanesePathOf } from './sitemap';

/**
 * Per-page hreflang links (Korean ↔ Japanese), paired by the same rule as the sitemap.
 * Pass the page's canonical URL (absolute, or a path such as '/' or '/ja'); returns the
 * `alternates` metadata with the canonical kept as given and, when the page has a
 * counterpart in the other language, `languages` for ko-KR, ja-JP and x-default (Korean).
 */

const SITE = 'https://zoellife.com';

function pathOf(canonical: string): string | null {
  if (canonical.startsWith('/')) return canonical.split(/[?#]/)[0];
  try {
    const u = new URL(canonical);
    return u.origin === SITE ? u.pathname : null;
  } catch {
    return null;
  }
}

/** The Korean and Japanese paths of a page, or null when only one language exists. */
export function languagePair(path: string): { ko: string; ja: string } | null {
  if (isJaPath(path)) {
    const ko = path.slice(JA_PREFIX.length) || '/';
    return japanesePathOf(ko) === path ? { ko, ja: path } : null;
  }
  const ja = japanesePathOf(path);
  return ja ? { ko: path, ja } : null;
}

export function withHreflang(canonical: string): NonNullable<Metadata['alternates']> {
  const path = pathOf(canonical);
  const pair = path ? languagePair(path) : null;
  if (!pair) return { canonical };
  const ko = `${SITE}${pair.ko === '/' ? '' : pair.ko}`;
  const ja = `${SITE}${pair.ja}`;
  return { canonical, languages: { 'ko-KR': ko, 'ja-JP': ja, 'x-default': ko } };
}
