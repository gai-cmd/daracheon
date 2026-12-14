// /ja/naver-live 홍보 영상 데이터 — 원본(src/lib/naver-live-promo.ts)의 영상·장면 이미지 경로는 그대로 쓰고
// 제목·설명·캡션만 일본어로 옮긴다 (영상 자막에 나온 내용만, 임의 효능 문구 추가 금지).
import { PROMO_VIDEO, type PromoChapter, type PromoScene } from '@/lib/naver-live-promo';

export type { PromoScene };

const BASE = '/naver-live';

export const PROMO_VIDEO_JA = {
  ...PROMO_VIDEO,
  title: '大羅天「眞」沈香オイル ― ひと粒に込めるまで',
  description:
    'ベトナムの直営農場で育てた沈香樹から、樹脂を含む部分を選び、72時間連続で蒸留。栽培施設の登録、DNA分析による樹種の確認、食品安全管理の認証を経て、カプセルひと粒に込めるまでを収めた90秒の映像です。',
};

const scene = (file: string, at: number, caption: string): PromoScene => ({
  src: `${BASE}/${file}`,
  at,
  caption,
});

export const PROMO_CHAPTERS_JA: PromoChapter[] = [
  {
    title: '原料',
    desc: 'ベトナム産アガロチャ（Aquilaria agallocha Roxb.）のうち、樹脂が染み込んだ部位だけを使います。',
    scenes: [
      scene('agallocha.jpg', 6, 'ベトナム産アガロチャ'),
      scene('resin.jpg', 30, '樹脂が染み込んだ沈香の部位'),
    ],
  },
  {
    title: '直営農場',
    desc: 'ベトナムの直営農場5か所で、沈香樹1本ずつに番号を付けて履歴を管理しています。',
    scenes: [
      scene('farm.jpg', 20, 'ベトナムの直営農場5か所'),
      scene('trace.jpg', 24, '沈香樹の個体ごとの履歴管理'),
    ],
  },
  {
    title: '抽出',
    desc: '余分な木質部を取り除き、樹脂を含む部分だけを選び、72時間連続で蒸留してオイルを得ます。',
    scenes: [
      scene('select.jpg', 33, '木質の除去 · 樹脂を含む部分の選別'),
      scene('distill.jpg', 36, '72時間連続蒸留'),
      scene('oil.jpg', 39, '沈香オイル'),
    ],
  },
  {
    title: '検証',
    desc: '栽培施設の登録からDNAによる樹種分析、食品安全管理の認証まで、書類で確認しています。',
    scenes: [
      scene('facility.jpg', 48, '登録・管理された沈香栽培施設'),
      scene('dna.jpg', 57, 'DNA分析による沈香樹の樹種確認'),
      scene('haccp.jpg', 63, 'HACCP · ISO 22000 · OCOP 4つ星'),
    ],
  },
  {
    title: '製品',
    desc: 'こうして得た沈香オイルを、ひと粒に込めました。1カプセルあたり沈香オイル3mg。',
    scenes: [
      scene('capsule.jpg', 15, 'ひと粒に込めるまで'),
      scene('dose.jpg', 75, '1カプセルあたり沈香オイル3mg'),
      scene('pack.jpg', 81, '大羅天「眞」沈香オイル'),
    ],
  },
];
