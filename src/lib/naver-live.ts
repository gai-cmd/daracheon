// 네이버 쇼핑라이브 정규 방송 편성 (NS홈쇼핑 broadcasts 와 별개 채널).
// 회차별 방송 타이틀/테마는 각 항목의 topic 에 둔다 (미정이면 비워 두면 "주제 추후 공개" 표시).
export const NAVER_LIVE_URL = 'https://shoppinglive.naver.com/livebridge/2100572';

export interface NaverLiveSession {
  round: number;
  /** 방송 시작 (KST ISO) */
  startAt: string;
  /** 방송 종료 (KST ISO) */
  endAt: string;
  topic?: string;
}

export const NAVER_LIVE_SESSIONS: NaverLiveSession[] = [
  {
    round: 1,
    startAt: '2026-11-26T19:00:00+09:00',
    endAt: '2026-11-26T20:00:00+09:00',
    topic: '[론칭] 황제의 보물, 베트남 대라천 참 침향오일 첫 공개 단독 혜택',
  },
  {
    round: 2,
    startAt: '2026-12-03T19:00:00+09:00',
    endAt: '2026-12-03T20:00:00+09:00',
    topic: "환(丸)과 비교 불가! 체내 흡수 빠른 '100% 참 침향오일' 캡슐의 진가",
  },
  {
    round: 3,
    startAt: '2026-12-10T19:00:00+09:00',
    endAt: '2026-12-10T20:00:00+09:00',
    topic: '추워진 날씨, 무너진 활력엔 명품 베트남 대라천 침향',
  },
  {
    round: 4,
    startAt: '2026-12-23T19:00:00+09:00',
    endAt: '2026-12-23T20:00:00+09:00',
    topic: '[기획전] 나를 위한 가장 귀한 투자, 대라천 침향오일 세트',
  },
  {
    round: 5,
    startAt: '2026-12-30T19:00:00+09:00',
    endAt: '2026-12-30T20:00:00+09:00',
    topic: '[총결산] 한 해 감사한 분께 드리는 최고의 명품 효도 선물',
  },
];

export type SessionState = 'upcoming' | 'live' | 'ended';

const KST_OFFSET_MS = 9 * 3600_000;
const DAY_MS = 86_400_000;

/** 주어진 epoch(ms)가 속한 KST 날짜의 00:00 (epoch ms). 서버/브라우저 타임존과 무관. */
function startOfKstDay(ms: number): number {
  return Math.floor((ms + KST_OFFSET_MS) / DAY_MS) * DAY_MS - KST_OFFSET_MS;
}

export function sessionState(s: NaverLiveSession, now: number): SessionState {
  const start = Date.parse(s.startAt);
  const end = Date.parse(s.endAt);
  if (now >= end) return 'ended';
  if (now >= start) return 'live';
  return 'upcoming';
}

/** 진행 중이거나 다음으로 예정된 회차. 모두 끝났으면 null. */
export function currentOrNextSession(now: number): NaverLiveSession | null {
  return NAVER_LIVE_SESSIONS.find((s) => sessionState(s, now) !== 'ended') ?? null;
}

/**
 * 회차 팝업 노출 시작 시각 — 방송일 전날 00:00 (KST). epoch ms.
 * 예: 12/23 19:00 방송 → 12/22 00:00 KST.
 */
export function popupWindowStart(s: NaverLiveSession): number {
  return startOfKstDay(Date.parse(s.startAt)) - DAY_MS;
}

/** 팝업 노출 여부: 방송일 전날 00:00 KST 이상 ~ 당일 방송 종료(endAt) 미만. */
export function isPopupOpen(s: NaverLiveSession, now: number): boolean {
  return now >= popupWindowStart(s) && now < Date.parse(s.endAt);
}

export interface PopupNotice {
  session: NaverLiveSession;
  state: Exclude<SessionState, 'ended'>;
  eyebrow: string;
  titleLines: [string, string];
  lead: string;
  cta: { label: string; href: string; external: boolean };
}

/**
 * 사이트 전역 팝업 문구 — 방송일 전날 00:00 KST ~ 방송 종료 시각까지만 노출한다.
 * 그 밖의 기간(방송 몇 주 전, 회차 사이, 전 회차 종료 후)에는 null(팝업 없음).
 * 편성표 페이지의 다음 회차 안내는 currentOrNextSession 을 그대로 써서 계속 보인다.
 * 방송 시간에는 네이버 라이브로 바로 보내고, 그 외에는 편성표 페이지로 보낸다.
 */
export function popupNotice(now: number): PopupNotice | null {
  const session = currentOrNextSession(now);
  if (!session) return null;
  if (!isPopupOpen(session, now)) return null;
  const brand = '대라천 네이버 쇼핑라이브';
  if (sessionState(session, now) === 'live') {
    return {
      session,
      state: 'live',
      eyebrow: 'NAVER SHOPPING LIVE · 지금 방송 중',
      titleLines: [brand, '지금 방송 중입니다'],
      lead: '지금 들어오시면 실시간으로 묻고 답하며 라이브 혜택을 받으실 수 있습니다.',
      cta: { label: '네이버 라이브 보기', href: NAVER_LIVE_URL, external: true },
    };
  }
  const first = session.round === 1;
  return {
    session,
    state: 'upcoming',
    eyebrow: `NAVER SHOPPING LIVE · ${first ? '첫 방송' : `${session.round}회차`}`,
    titleLines: [brand, first ? '첫 방송을 시작합니다' : `${session.round}회차 방송 안내`],
    lead: '방송 시간에 들어오시면 실시간으로 묻고 답하며 라이브 혜택을 받으실 수 있습니다.',
    cta: { label: '방송 일정 보기', href: '/naver-live', external: false },
  };
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** "11월 26일(목) 19:00–20:00" — KST 기준 */
export function formatSessionKst(s: NaverLiveSession): string {
  const toKst = (iso: string) => new Date(Date.parse(iso) + KST_OFFSET_MS);
  const a = toKst(s.startAt);
  const b = toKst(s.endAt);
  const hm = (d: Date) =>
    `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${a.getUTCMonth() + 1}월 ${a.getUTCDate()}일(${WEEKDAYS[a.getUTCDay()]}) ${hm(a)}–${hm(b)}`;
}
