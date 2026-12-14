import jaCategories from '@/content/ja/productCategories.json';

// 일본어판 공용 라벨 — 헤더 메뉴·제품 분류. 원본 데이터(어드민 편집)는 한국어 라벨을 담고 있으므로
// href·id 로 일본어 라벨을 찾는다. 번역 JSON(src/content/ja)에 일본어 라벨이 있으면 그것을 우선한다.

const HANGUL = /[가-힣]/;

/** 문자열에 한글이 없으면 true — 번역이 끝난 값인지 가늠한다. */
export function isTranslated(v: string | undefined | null): v is string {
  return typeof v === 'string' && v.trim() !== '' && !HANGUL.test(v);
}

// 메인 메뉴 href → 일본어 라벨. 어드민이 바꾼 한국어 라벨과 무관하게 경로로 고정한다.
const NAV_LABELS_JA: Record<string, string> = {
  '/about-agarwood': '沈香について',
  '/brand-story': 'ブランドストーリー',
  '/media': '沈香農場の物語',
  '/products': '製品紹介',
  '/home-shopping': 'テレビショッピング特設ページ',
  '/naver-live': 'NAVERショッピングライブ',
  '/company': '会社概要',
  '/blog': 'ブログ',
  '/reviews': 'お客様の声',
  '/showroom': 'ショールーム',
  '/process': '生産工程',
  '/videos': '動画',
  '/guide': '製品詳細',
};

export function jaNavLabel(href: string, fallback: string): string {
  return NAV_LABELS_JA[href] ?? (isTranslated(fallback) ? fallback : 'その他');
}

// 제품 분류 id(한국어 키, 데이터 키라 번역하지 않음) → 일본어 라벨 기본값.
const CATEGORY_LABELS_JA: Record<string, string> = {
  all: 'すべて',
  오일: '沈香オイル',
  환: '沈香丸',
  수: '沈香水',
  차: '沈香茶',
  스틱: '沈香スティック',
  향: '沈香線香',
  팔찌: '沈香ブレスレット・念珠',
};

const JA_CATEGORY_JSON = new Map(
  (jaCategories as Array<{ id: string; label?: string }>).map((c) => [c.id, c.label]),
);

/** 제품 분류 id → 일본어 라벨. 번역 JSON → 기본 표 → 원래 값 순서. */
export function jaCategoryLabel(id: string, fallback?: string): string {
  const fromJson = JA_CATEGORY_JSON.get(id);
  if (isTranslated(fromJson)) return fromJson;
  return CATEGORY_LABELS_JA[id] ?? (isTranslated(fallback) ? fallback : 'その他');
}
