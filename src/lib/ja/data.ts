// 일본어판(/ja) 콘텐츠 로더.
// 운영 Blob 콘텐츠를 스냅샷한 뒤 일본어로 번역한 정적 JSON(src/content/ja)을 읽는다.
// 원본(Blob)과 같은 데이터 구조를 유지하므로, 한국어 페이지의 readSingleSafe/readDataSafe
// 호출을 readJaSingle/readJaList 로 바꾸기만 하면 된다.
import pages from '@/content/ja/pages.json';
import company from '@/content/ja/company.json';
import announcement from '@/content/ja/announcement.json';
import products from '@/content/ja/products.json';
import productCategories from '@/content/ja/productCategories.json';
import media from '@/content/ja/media.json';
import reviews from '@/content/ja/reviews.json';
import broadcasts from '@/content/ja/broadcasts.json';
import productGuides from '@/content/ja/product-guides.json';
import blogPosts from '@/content/ja/blogPosts.json';
import blogCategories from '@/content/ja/blogCategories.json';
import faq from '@/content/ja/faq.json';

const SINGLES = { pages, company, announcement } as const;

const LISTS = {
  products,
  productCategories,
  media,
  reviews,
  broadcasts,
  'product-guides': productGuides,
  blogPosts,
  blogCategories,
  faq,
} as const;

export type JaSingleName = keyof typeof SINGLES;
export type JaListName = keyof typeof LISTS;

// 원본 db 레이어와 같은 시그니처(async)로 맞춘다. 호출 측이 결과를 수정해도
// 공유 모듈 객체가 오염되지 않도록 깊은 복사본을 돌려준다.
export async function readJaSingle<T = unknown>(name: JaSingleName): Promise<T | null> {
  const v = SINGLES[name] as unknown;
  return v == null ? null : (structuredClone(v) as T);
}

export async function readJaList<T = unknown>(name: JaListName): Promise<T[]> {
  const v = LISTS[name] as unknown;
  return Array.isArray(v) ? (structuredClone(v) as T[]) : [];
}
