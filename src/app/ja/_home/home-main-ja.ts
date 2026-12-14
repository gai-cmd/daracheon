import { SNS_SAMPLE } from '@/data/sns-sample';
import { HOME_MAIN_BLOB, HOME_MAIN_DEFAULTS, resolveHomeMain, type HomeMain } from '@/lib/home-main';

/**
 * 일본어판 메인(/ja) 문구 기본값 — 원본 HOME_MAIN_DEFAULTS(src/lib/home-main.ts)의 일본어판.
 * 링크·영상·이미지 값은 원본과 같다. 링크는 렌더할 때 jaHref 로 /ja 경로로 바꾼다.
 *
 * 번역 콘텐츠(pages.homeMain)가 있으면 그 값을 위에 얹는다. resolveHomeMain 은 빈 칸을
 * 한국어 기본값으로 채우므로, 먼저 이 일본어 기본값을 깔아 빈 칸이 한국어로 새지 않게 한다.
 */
const B = HOME_MAIN_BLOB;

// 인스타그램 릴스 표지 문구(공식 계정 스냅샷 src/data/sns-sample.ts) — id 로 일본어 문구를 붙인다.
const IG_CAPTIONS_JA: Record<string, string> = {
  DdkZiWmRCeu: '頑張った一日の夜に、自分をいたわる小さな習慣',
  DcDUH3aRpKO: 'この木が、世界でいちばん高価なオイルになるまで',
  DcAA9lbxQH6: '社長に内緒で沈香樹を焚いてみた',
  Db7r8uLxjDT: '本物の沈香を焚くと起こること',
  DbsRQMfRXsI: '沈香を買うときは、この3つだけ確認してください',
};

export const HOME_MAIN_DEFAULTS_JA: HomeMain = {
  intro: {
    badgeChip: '25年以上',
    badgeText: 'ベトナムの直営農場で育てた沈香',
    headline: '苗木の栽培から蒸留まで、\n自社で手がける*本物の沈香*',
    subline:
      '韓国食品医薬品安全処（MFDS）の告示に記載された沈香樹の学名は、*Aquilaria agallocha Roxburgh*。\n産地での栽培から製品づくりまで、私たちが責任を持ってお届けする*大羅天（タラチョン）「眞」沈香*です。',
    primary: { label: '製品を見る', href: '/products' },
    secondary: { label: '本物の沈香の見分け方', href: '/about-agarwood' },
  },
  news: { chip: 'NEW', label: 'お知らせ', title: '新着*情報*' },
  stats: [
    { value: 25, unit: '年以上', label: '研究・栽培・生産' },
    { value: 200, unit: 'ha', label: '直営農場の総面積' },
    { value: 5, unit: '地域', label: 'ベトナムの直営農場所在地' },
    { value: 12, unit: '件以上', label: '認証・特許' },
  ],
  marquee: [
    'MFDSの告示に記載された学名：Aquilaria agallocha Roxburgh',
    'ベトナムの直営農場で25年以上にわたる栽培実績',
    'ベトナム5地域の直営農場 約200ha',
    '産地での栽培から製品づくりまで自社で一貫管理',
    '苗木から採取・蒸留まで',
    '認証・特許12件以上',
  ],
  tiles: {
    hero: {
      chip: '農場の映像',
      kicker: '沈香農場の物語',
      title: 'ベトナムの直営農場で行う\n沈香の選別作業',
      sub: '苗木から採取・蒸留まで、映像と写真でお伝えします',
      href: '/media',
      video: `${B}/uploads/home-main/farm-loop.mp4`,
      poster: `${B}/uploads/home-main/farm-poster.jpg`,
    },
    onair: {
      kicker: 'テレビショッピング',
      title: 'テレビショッピング特設ページ',
      sub: '過去の放送を見る',
      href: '/home-shopping',
      video: `${B}/uploads/home-main/onair-loop.mp4`,
    },
    stats: { kicker: '数字で見る大羅天' },
    ring: {
      kicker: '本物の沈香の見分け方',
      title: '本物の沈香を見分けるには、まず学名を確認しましょう',
      latin: 'Aquilaria agallocha Roxburgh',
      note: 'MFDSの告示に記載された学名や、認証・産地をもとに見分ける方法',
      href: '/about-agarwood',
      image: `${B}/uploads/pages/species-card-roxburgh.jpg`,
    },
    brand: {
      kicker: 'ブランドストーリー',
      title: '25年以上にわたり、産地からお客様のもとまで自社で一貫してお届けしています',
      sub: 'ベトナムの直営農場での生産から韓国での直接販売まで',
      href: '/brand-story',
      image: `${B}/pages/hero/company-hero-default.jpg`,
      video: `${B}/uploads/home-main/brand-loop.mp4`,
    },
    showroom: {
      kicker: 'ショールーム',
      title: '原木から製品まで、実物をご覧になり、香りをお確かめいただけます',
      href: '/showroom',
      video: `${B}/uploads/home-main/showroom-loop.mp4`,
      poster: `${B}/uploads/home-main/showroom-poster.jpg`,
    },
  },
  closing: {
    line: '本物の沈香を、*ぜひご自身でお確かめください*',
    primary: { label: 'お問い合わせ', href: '/company#contact' },
    secondary: { label: 'ショールームを見る', href: '/showroom' },
  },
  // 유튜브 영상 제목은 채널 원제목(한국어)이라 그대로 둔다.
  youtube: HOME_MAIN_DEFAULTS.youtube,
  instagram: {
    ...SNS_SAMPLE.instagram,
    name: '大羅天「眞」沈香',
    posts: SNS_SAMPLE.instagram.posts.map((p) => ({ ...p, caption: IG_CAPTIONS_JA[p.id] ?? p.caption })),
  },
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 객체는 키 단위로 합치고, 배열·원시값은 덮어쓴다(빈 배열·빈 문자열은 기본값 유지). */
function mergeOver(base: unknown, over: unknown): unknown {
  if (over === undefined || over === null) return base;
  if (Array.isArray(over) && over.length === 0) return base;
  if (typeof over === 'string' && !over.trim()) return base;
  if (!isRecord(base) || !isRecord(over)) return over;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = mergeOver(base[k], v);
  return out;
}

/** 일본어판 pages.homeMain → 렌더용 값. 비어 있는 칸은 일본어 기본값으로 채운다. */
export function resolveHomeMainJa(raw: unknown): HomeMain {
  return resolveHomeMain(mergeOver(HOME_MAIN_DEFAULTS_JA, isRecord(raw) ? raw : {}));
}
