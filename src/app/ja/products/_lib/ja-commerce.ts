/**
 * 일본어판(/ja) 커머스 화면 공용 헬퍼.
 * 원본 lib(utils.formatPrice, seo/product-meta, seo/product-image-alt, seo/image)가 한국어 문구를
 * 만들어 내므로, /ja 의 products·guide·reviews·showroom 에서 쓰는 일본어 사본을 여기에 둔다.
 * 원칙은 원본과 같다 — 데이터에 이미 있는 값만 조합하고 새 문구(효능·인증·날짜)를 지어내지 않는다.
 */
import type { Product } from '@/data/products';
import type { ProductGuide } from '@/data/productGuides';
import { imageObject, SITE_URL, type ImageObjectInput } from '@/lib/seo/image';

export { SITE_URL };
export const JA_SITE_URL = `${SITE_URL}/ja`;
export const JA_SITE_NAME = '大羅天 ZOEL LIFE';
export const JA_BRAND = '大羅天「眞」沈香';
export const JA_LOCALE = 'ja_JP';

/** 원화 가격 — 환산하지 않고 「○○,○○○ウォン」으로 표기한다. */
export function formatJaPrice(price: number): string {
  return `${price.toLocaleString('ja-JP')}ウォン`;
}

/**
 * 저장된 표시 가격 문자열(예: '350,000원', '가격 문의')을 일본어 표기로 바꾼다.
 * 번역 데이터가 이미 일본어면 그대로 둔다.
 */
export function jaPriceText(display: string | undefined | null): string {
  const s = (display ?? '').trim();
  if (!s) return 'お問い合わせ';
  if (/\d/.test(s)) return s.replace(/\s*(원|₩)\s*/g, 'ウォン').replace(/~/g, '〜');
  // 숫자가 없는 표기(가격 문의 등) — 한글이면 일본어 안내로 바꾼다.
  return /[가-힣]/.test(s) ? 'お問い合わせ' : s;
}

/** 카테고리 판별 — 카테고리 id(데이터 키) 대신 영문 카테고리명으로 본다. */
export function isCategoryEn(p: Pick<Product, 'categoryEn'>, en: string): boolean {
  return (p.categoryEn ?? '').toLowerCase() === en.toLowerCase();
}

/**
 * 포장 표시사항(제품상세)에서 "라벨: 값" 한 줄의 값을 꺼낸다. 라벨은 여러 표기(일본어·원문)를 받는다.
 */
export function guideFieldAny(guide: ProductGuide | undefined, labels: string[]): string | undefined {
  for (const label of labels) {
    const re = new RegExp(`^${label}\\s*[:：]\\s*(.+)$`);
    const hit = guide?.sections
      .flatMap((sec) => sec.body)
      .map((line) => re.exec(line.trim())?.[1]?.trim())
      .find(Boolean);
    if (hit) return hit;
  }
  return undefined;
}

// 원문 데이터가 아직 번역되지 않았을 때도 값을 찾을 수 있도록 원문 라벨을 함께 둔다(데이터 키).
export const LABEL_COUNTRY = ['製造国', '原産国', '제조국'];
export const LABEL_NET = ['内容量', '내용량'];
export const LABEL_MAKER = ['製造元', '製造者', '제조원'];

// specs 객체 키는 데이터 키라 한국어로 남는다 — /ja 화면 라벨만 일본어로 바꾼다(없으면 키 그대로).
const SPEC_LABEL_JA: Record<string, string> = {
  성분: '成分',
  중량: '重量',
  소비기한: '消費期限',
  음용법: '飲み方',
  보관방법: '保存方法',
  포장: '包装',
  사용법: '使い方',
  원산지: '原産地',
  수종: '樹種',
  인증: '認証',
  부피: '容量',
  내용량: '内容量',
};

export function jaSpecLabel(key: string): string {
  return SPEC_LABEL_JA[key.trim()] ?? key;
}

/** "<제품명> <카테고리 라벨>" — 라벨이 이름에 이미 들어 있으면(공백 무시) 반복하지 않는다. */
export function jaProductNameWithLabel(name: string, categoryLabel: string | undefined): string {
  const n = name.trim();
  const label = categoryLabel?.trim();
  const squash = (s: string) => s.replace(/\s+/g, '');
  return label && label !== 'すべて' && !squash(n).includes(squash(label)) ? `${n} ${label}` : n;
}

/** 제품 상세 갤러리 이미지 대체텍스트 — "<제품名> <ラベル> 製品写真 N". */
export function jaProductImageAlt(name: string, categoryLabel: string | undefined, index: number): string {
  return `${jaProductNameWithLabel(name, categoryLabel)} 製品写真 ${index}`;
}

/** 제품 상세 <title> — seoTitle 이 있으면 그대로(브랜드 없으면 접미사), 없으면 "제품명 | 브랜드". */
export function jaProductSeoTitle(p: Product): string {
  const custom = p.seoTitle?.trim();
  if (custom) return custom.includes('大羅天') ? custom : `${custom} | ${JA_BRAND}`;
  return p.name.includes('大羅天') ? p.name : `${p.name} | ${JA_BRAND}`;
}

function specValue(p: Product, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = p.specs?.[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return undefined;
}

/**
 * 제품 상세 meta description — seoDescription → 짧은 설명(60자 이상) → 구조화 필드 조합.
 * 일본어는 글자 밀도가 높아 원본과 같은 120자 상한을 쓴다.
 */
export function jaProductSeoDescription(
  p: Product,
  categoryLabel: string | undefined,
  extras: { countryOfManufacture?: string; netContent?: string } = {},
): string | undefined {
  const custom = p.seoDescription?.trim();
  if (custom) return custom;
  const base = (p.shortDescription || p.description?.slice(0, 160) || '').trim();
  if (base.length >= 60) return base;

  const label = categoryLabel && !p.name.includes(categoryLabel) ? categoryLabel : '';
  const brand = p.name.includes('大羅天') ? '' : JA_BRAND;
  const brandBody = [brand, label].filter(Boolean).join(' ');
  const baseSentence = base && !/[.!?。]$/.test(base) ? `${base}。` : base;
  let out = `${p.name}${brandBody ? `｜${brandBody}。` : '。'}${baseSentence}`;
  if (out.length > 120) return base || undefined;

  const fresh = (v?: string) => (v && !base.includes(v) ? v : undefined);
  const capacity = fresh(specValue(p, ['内容量', '重量', '容量', '中量', '包装', '중량', '내용량', '용량', '부피', '포장']) ?? extras.netContent);
  const origin = fresh(specValue(p, ['原産地', '원산지']));
  const madeIn = fresh(extras.countryOfManufacture);
  const ingredient = fresh(specValue(p, ['成分', '原材料', '성분', '원료', '원재료']));
  const optional = [
    capacity ? `内容量 ${capacity}。` : '',
    origin ? `原産地 ${origin}。` : madeIn ? `製造国 ${madeIn}。` : '',
    ingredient ? `成分 ${ingredient}。` : '',
  ].filter(Boolean);
  for (const seg of optional) {
    if ((out + seg).length <= 120) out += seg;
  }
  return out;
}

/** 일본어판 ImageObject — 원본 생성기에 언어·크레딧·저작권 표기만 일본어로 덮어쓴다. */
export function jaImageObject(input: ImageObjectInput): Record<string, unknown> {
  return {
    ...imageObject(input),
    inLanguage: 'ja-JP',
    creditText: input.creditText ?? JA_SITE_NAME,
    copyrightNotice: '© ZOEL LIFE（株式会社 ZOEL LIFE／大羅天 ZOEL LIFE）',
  };
}
