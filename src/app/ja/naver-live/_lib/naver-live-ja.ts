// 일본어판 네이버 쇼핑라이브 헬퍼 — 원본(src/lib/naver-live.ts)의 편성·상태 판정은 그대로 쓰고,
// 한국어로 나오는 문구(회차 주제·날짜 표기)만 일본어로 바꾼다. 원본은 테스트가 있으므로 수정하지 않는다.
import {
  NAVER_LIVE_SESSIONS,
  currentOrNextSession,
  type NaverLiveSession,
} from '@/lib/naver-live';

export { NAVER_LIVE_URL, sessionState } from '@/lib/naver-live';

// 회차별 방송 주제 (일본어). 원본에 회차가 추가됐는데 여기 번역이 없으면 한국어 주제 대신 「テーマは後日公開」를 보인다.
const TOPIC_JA: Record<number, string> = {
  1: '【初公開】皇帝の宝、ベトナム産の大羅天「眞」沈香オイル — ライブ限定特典もご用意',
  2: '丸タイプとの違いをご紹介。大羅天「眞」沈香オイルカプセルの特長',
  3: '寒さが増す季節にご紹介する、ベトナム産の大羅天「眞」沈香',
  4: '【特集】自分を大切にするための、とっておきの選択、大羅天沈香オイルセット',
  5: '【年末総決算】1年の感謝を込めて、ご両親に贈るとっておきのギフト',
};

function toJa(s: NaverLiveSession): NaverLiveSession {
  return { ...s, topic: TOPIC_JA[s.round] ?? 'テーマは後日公開' };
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
