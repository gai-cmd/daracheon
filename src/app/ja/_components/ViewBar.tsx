/**
 * 일본어판 목록 카드 썸네일 아래의 조회수·AI 유입 바 (SPEC-20261215-ja-view-bar).
 * 훅·'use client' 없이 서버·클라이언트 컴포넌트 양쪽에서 쓴다.
 * dark-theme.css 가 --lx-* 토큰을 반전 재정의하므로 고정 hex 만 쓴다.
 */

/**
 * 누적 기간의 시작일.
 * @cc:careful `@/lib/ja/page-metrics` 의 JA_METRICS_SINCE 와 같아야 한다. 그 모듈은 서버 전용(next/cache·crypto)이라
 * 클라이언트 번들(ProductsClient)로 끌려오지 않게 여기서 import 하지 않는다. ja-view-bar.test.ts 가 두 값을 맞춰 본다.
 */
const SINCE = '2026-12-14';
/** @cc:careful `KO_METRICS_SINCE` 와 같아야 한다 (같은 이유로 import 하지 않는다). */
const KO_SINCE = '2025-01-01';

const GOLD = '#c9a84c';
const TRACK = 'rgba(201,168,76,0.15)';

export interface ViewBarProps {
  ratio: number;
  pv30: number;
  ai30: number;
  pvAll: number;
  aiAll: number;
  /** 'ko' 면 한국어 문구 (SPEC-20261216-ko-view-bar). 기본 'ja'. */
  locale?: 'ja' | 'ko';
}

const fmt = (n: number) => n.toLocaleString('en-US');

export default function ViewBar({ ratio, pv30, ai30, pvAll, aiAll, locale = 'ja' }: ViewBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio || 0)) * 1000) / 10;
  const ko = locale === 'ko';
  return (
    <div
      data-view-bar=""
      title={
        ko
          ? `누적 ${fmt(pvAll)} PV · AI 유입 ${fmt(aiAll)} (${KO_SINCE}~)`
          : `累計 ${fmt(pvAll)} PV · AI流入 ${fmt(aiAll)}（${SINCE}〜）`
      }
      style={{ paddingTop: 8 }}
    >
      <div style={{ height: 3, width: '100%', background: TRACK, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: GOLD }} />
      </div>
      <div
        style={{
          marginTop: 4,
          fontSize: 11,
          lineHeight: 1.4,
          color: GOLD,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '0.02em',
        }}
      >
        {ko
          ? `30일 ${fmt(pv30)} PV · 누적 ${fmt(pvAll)} · AI 유입 ${fmt(ai30)}`
          : `30日 ${fmt(pv30)} PV · 累計 ${fmt(pvAll)} · AI流入 ${fmt(ai30)}`}
      </div>
    </div>
  );
}
