import { describe, expect, it } from 'vitest';
import {
  NAVER_LIVE_SESSIONS,
  NAVER_LIVE_URL,
  currentOrNextSession,
  popupNotice,
  popupWindowStart,
} from '@/lib/naver-live';

const at = (iso: string) => Date.parse(iso);

describe('popupNotice 노출 기간', () => {
  it('4회차 노출 시작은 방송일 전날 00:00 KST', () => {
    const r4 = NAVER_LIVE_SESSIONS.find((s) => s.round === 4)!;
    expect(new Date(popupWindowStart(r4)).toISOString()).toBe('2026-12-21T15:00:00.000Z');
  });

  it('5회차 노출 시작은 방송일 전날 00:00 KST', () => {
    const r5 = NAVER_LIVE_SESSIONS.find((s) => s.round === 5)!;
    expect(new Date(popupWindowStart(r5)).toISOString()).toBe('2026-12-28T15:00:00.000Z');
  });

  it('전날 00:00 직전에는 노출하지 않는다 (4회차)', () => {
    expect(popupNotice(at('2026-12-21T23:59:59+09:00'))).toBeNull();
  });

  it('전날 00:00 부터 노출한다 (4회차, 12/22)', () => {
    const n = popupNotice(at('2026-12-22T00:00:00+09:00'));
    expect(n?.session.round).toBe(4);
    expect(n?.state).toBe('upcoming');
    expect(n?.eyebrow).toBe('NAVER SHOPPING LIVE · 4회차');
    expect(n?.titleLines).toEqual(['대라천 네이버 쇼핑라이브', '4회차 방송 안내']);
    expect(n?.cta).toEqual({ label: '방송 일정 보기', href: '/naver-live', external: false });
  });

  it('4회차 방송일 아침에도 노출한다 (12/23 09:00)', () => {
    const n = popupNotice(at('2026-12-23T09:00:00+09:00'));
    expect(n?.session.round).toBe(4);
    expect(n?.state).toBe('upcoming');
  });

  it('방송 시간 중에는 라이브 안내 (12/23 19:30)', () => {
    const n = popupNotice(at('2026-12-23T19:30:00+09:00'));
    expect(n?.session.round).toBe(4);
    expect(n?.state).toBe('live');
    expect(n?.eyebrow).toBe('NAVER SHOPPING LIVE · 지금 방송 중');
    expect(n?.titleLines).toEqual(['대라천 네이버 쇼핑라이브', '지금 방송 중입니다']);
    expect(n?.lead).toContain('지금 들어오시면');
    expect(n?.cta).toEqual({ label: '네이버 라이브 보기', href: NAVER_LIVE_URL, external: true });
  });

  it('방송 종료 시각(endAt)에는 노출하지 않는다 (12/23 20:00)', () => {
    expect(popupNotice(at('2026-12-23T20:00:00+09:00'))).toBeNull();
  });

  it('종료 다음 날에도 노출하지 않는다 (12/24)', () => {
    expect(popupNotice(at('2026-12-24T12:00:00+09:00'))).toBeNull();
  });

  it('5회차는 12/29 00:00 부터 12/30 종료까지 노출한다', () => {
    expect(popupNotice(at('2026-12-28T23:59:59+09:00'))).toBeNull();
    const before = popupNotice(at('2026-12-29T00:00:00+09:00'));
    expect(before?.session.round).toBe(5);
    expect(before?.state).toBe('upcoming');
    expect(before?.titleLines).toEqual(['대라천 네이버 쇼핑라이브', '5회차 방송 안내']);
    const day = popupNotice(at('2026-12-30T12:00:00+09:00'));
    expect(day?.session.round).toBe(5);
    const live = popupNotice(at('2026-12-30T19:30:00+09:00'));
    expect(live?.state).toBe('live');
    expect(popupNotice(at('2026-12-30T20:00:00+09:00'))).toBeNull();
  });

  it('지금(2026-12-14)은 팝업을 노출하지 않는다', () => {
    expect(popupNotice(at('2026-12-14T13:51:00+09:00'))).toBeNull();
  });

  it('1회차도 전날 00:00 이전에는 노출하지 않는다', () => {
    expect(popupNotice(at('2026-11-24T23:59:59+09:00'))).toBeNull();
  });

  it('1회차는 11/25 00:00 ~ 11/26 종료까지 노출한다', () => {
    const n = popupNotice(at('2026-11-25T00:00:00+09:00'));
    expect(n?.session.round).toBe(1);
    expect(n?.eyebrow).toBe('NAVER SHOPPING LIVE · 첫 방송');
    expect(n?.titleLines).toEqual(['대라천 네이버 쇼핑라이브', '첫 방송을 시작합니다']);
    expect(n?.cta).toEqual({ label: '방송 일정 보기', href: '/naver-live', external: false });
    expect(popupNotice(at('2026-11-26T19:30:00+09:00'))?.state).toBe('live');
    expect(popupNotice(at('2026-11-26T20:00:00+09:00'))).toBeNull();
  });

  it('마지막 회차가 끝나면 노출하지 않는다', () => {
    const last = NAVER_LIVE_SESSIONS[NAVER_LIVE_SESSIONS.length - 1];
    expect(popupNotice(Date.parse(last.endAt))).toBeNull();
  });
});

describe('currentOrNextSession (편성표 페이지용 기본 동작 유지)', () => {
  it('팝업 기간이 아니어도 다음 회차를 돌려준다', () => {
    expect(currentOrNextSession(at('2026-12-14T13:51:00+09:00'))?.round).toBe(4);
    expect(currentOrNextSession(at('2026-12-21T23:59:59+09:00'))?.round).toBe(4);
  });

  it('회차 종료 후에는 다음 회차로 넘어간다', () => {
    expect(currentOrNextSession(at('2026-11-26T20:00:00+09:00'))?.round).toBe(2);
    expect(currentOrNextSession(at('2026-12-24T00:00:00+09:00'))?.round).toBe(5);
  });

  it('모든 회차가 끝나면 null', () => {
    const last = NAVER_LIVE_SESSIONS[NAVER_LIVE_SESSIONS.length - 1];
    expect(currentOrNextSession(Date.parse(last.endAt))).toBeNull();
  });
});
