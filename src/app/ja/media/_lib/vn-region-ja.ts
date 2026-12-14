/**
 * 좌표 → 대략 지역명 (일본어판). 원본 src/lib/vn-region.ts 와 같은 판정에 지역명만 일본어로 바꾼 사본.
 * 정확 좌표를 공개하지 않으면서 "실제 베트남 현장"임을 지역명으로만 알린다.
 */

interface Site {
  name: string;
  lat: number;
  lng: number;
}

// 직영 농장 5개 산지 대략 좌표.
const SITES: Site[] = [
  { name: 'ハティン', lat: 18.34, lng: 105.9 }, // Ha Tinh
  { name: 'ニャチャン', lat: 12.24, lng: 109.19 }, // Nha Trang
  { name: 'ラムドン', lat: 11.94, lng: 108.44 }, // Lam Dong (Da Lat)
  { name: 'ドンナイ', lat: 10.95, lng: 106.82 }, // Dong Nai
  { name: 'フーコック', lat: 10.22, lng: 103.96 }, // Phu Quoc
];

/** 가장 가까운 산지가 약 1°(~110km) 이내면 "ベトナム・<산지>", 베트남 범위면 "ベトナムの現場", 그 외 "現場". */
export function regionLabelJa(lat: number, lng: number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '現場';
  let best: Site | null = null;
  let bestD = Infinity;
  for (const s of SITES) {
    const d = Math.hypot(lat - s.lat, lng - s.lng);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  if (best && bestD < 1.0) return `ベトナム・${best.name}`;
  // 베트남 본토 대략 경계 안이면 일반 표기.
  if (lat >= 8 && lat <= 24 && lng >= 102 && lng <= 110) return 'ベトナムの現場';
  return '現場';
}
