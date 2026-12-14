// 일본어판 방송 일시 표기 — 원본 src/lib/broadcasts.ts 의 formatBroadcastDateTime(한국어 요일·AM/PM)을
// 일본어 표기로 바꾼 사본. 시간대는 원본과 같이 KST(Asia/Seoul, 일본 시간과 같은 UTC+9) 기준.
const KST = 'Asia/Seoul';
const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];

/** ISO → KST 연/월/일/요일 + '午後9:40' 형태 시간 라벨. */
export function kstPartsJa(iso: string): {
  year: number;
  month: number;
  day: number;
  weekday: string;
  timeLabel: string;
} {
  const d = new Date(iso);
  const dp = new Intl.DateTimeFormat('en-US', {
    timeZone: KST,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).formatToParts(d);
  const num = (t: string) => Number(dp.find((p) => p.type === t)?.value ?? '0');
  const wdEn = dp.find((p) => p.type === 'weekday')?.value ?? '';
  const wdIdx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wdEn);
  const tp = new Intl.DateTimeFormat('en-US', {
    timeZone: KST,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(d);
  const hour = tp.find((p) => p.type === 'hour')?.value ?? '';
  const minute = tp.find((p) => p.type === 'minute')?.value ?? '';
  const ap = (tp.find((p) => p.type === 'dayPeriod')?.value ?? '').toUpperCase();
  const apJa = ap === 'AM' ? '午前' : ap === 'PM' ? '午後' : ap;
  return {
    year: num('year'),
    month: num('month'),
    day: num('day'),
    weekday: wdIdx >= 0 ? WEEKDAYS_JA[wdIdx] : '',
    timeLabel: `${apJa}${hour}:${minute}`,
  };
}

/** '2026年6月19日（金）午後9:40' — KST 기준 통일 표기. */
export function formatBroadcastDateTimeJa(iso: string): string {
  const p = kstPartsJa(iso);
  return `${p.year}年${p.month}月${p.day}日（${p.weekday}）${p.timeLabel}`;
}
