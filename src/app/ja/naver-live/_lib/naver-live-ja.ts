// 일본어판 네이버 쇼핑라이브 헬퍼 — 원본(src/lib/naver-live.ts)의 편성·상태 판정은 그대로 쓰고,
// 한국어로 나오는 문구(회차 주제·날짜 표기)만 일본어로 바꾼다. 원본은 테스트가 있으므로 수정하지 않는다.
import {
  NAVER_LIVE_SESSIONS,
  currentOrNextSession,
  type NaverLiveSession,
} from '@/lib/naver-live';

export { NAVER_LIVE_URL, sessionState } from '@/lib/naver-live';

// 회차별 방송 주제 (일본어). 원본에 회차가 추가됐는데 여기 번역이 없으면 원문 주제를 그대로 보인다.
const TOPIC_JA: Record<number, string> = {
  1: '【ローンチ】皇帝の宝、ベトナム大羅天「眞」沈香オイルを初公開——ライブ限定特典',
  2: '丸（がん）とはひと味違う、体内への吸収が早い『100%「眞」沈香オイル』カプセルの真価',
  3: '寒さが増す季節、揺らぎがちな毎日の活力に——名品・ベトナム大羅天沈香',
  4: '【特集】自分のためのいちばん贅沢な投資、大羅天沈香オイルセット',
  5: '【年末総決算】一年の感謝を込めて大切な方へ贈る、最高の名品親孝行ギフト',
};

function toJa(s: NaverLiveSession): NaverLiveSession {
  return { ...s, topic: TOPIC_JA[s.round] ?? s.topic };
}

export const NAVER_LIVE_SESSIONS_JA: NaverLiveSession[] = NAVER_LIVE_SESSIONS.map(toJa);

export function currentOrNextSessionJa(now: number): NaverLiveSession | null {
  const s = currentOrNextSession(now);
  return s ? toJa(s) : null;
}

const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];

/** "11月26日（木）19:00–20:00" — 韓国時間(KST)基準 */
export function formatSessionKstJa(s: NaverLiveSession): string {
  const toKst = (iso: string) => new Date(Date.parse(iso) + 9 * 3600_000);
  const a = toKst(s.startAt);
  const b = toKst(s.endAt);
  const hm = (d: Date) =>
    `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${a.getUTCMonth() + 1}月${a.getUTCDate()}日（${WEEKDAYS_JA[a.getUTCDay()]}）${hm(a)}–${hm(b)}`;
}
