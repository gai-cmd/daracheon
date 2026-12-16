'use client';

import { usePathname } from 'next/navigation';
import type { JaPageMetric, JaPageMetrics } from '@/lib/ja/page-metrics';

// SPEC-20261215-ja-view-bar REQ-13 — the current /ja page's own 30-day views and AI referrals.
// @cc:careful Keep in step with JA_METRICS_SINCE in src/lib/ja/page-metrics.ts (client code must not import it).
const SINCE = '2026-12-14';
// @cc:careful Keep in step with KO_METRICS_SINCE (SPEC-20261216-ko-view-bar).
const KO_SINCE = '2025-01-01';

/** Same rule as normalizeGaPath (decode, drop query/hash and trailing slash), kept local for the client bundle. */
export function pagePathKey(pathname: string): string {
  let p = pathname.split(/[?#]/)[0] || '/';
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep malformed input as is
  }
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

const fmt = (n: number) => n.toLocaleString('en-US');

/** Korean stat skips /ja, which has its own. Immersive areas are hidden by ChromeGate in the root layout. */
export function isKoStatPath(key: string): boolean {
  return !(key === '/ja' || key.startsWith('/ja/'));
}

/** The fixed bottom-right pill. `locale` picks the wording and the since date. */
export function PageStatPill({ m, locale = 'ja' }: { m: JaPageMetric; locale?: 'ja' | 'ko' }) {
  const ko = locale === 'ko';
  return (
    <div
      data-page-stat={locale}
      title={
        ko
          ? `누적 ${fmt(m.pvAll)} PV · AI 유입 ${fmt(m.aiAll)} (${KO_SINCE}~)`
          : `累計 ${fmt(m.pvAll)} PV · AI流入 ${fmt(m.aiAll)}（${SINCE}〜）`
      }
      className="ja-page-stat"
    >
      {ko ? (
        <>
          <span style={{ color: '#c9a84c' }}>이 페이지</span> 30일 {fmt(m.pv30)} PV · 누적 {fmt(m.pvAll)} · AI 유입{' '}
          {fmt(m.ai30)}
        </>
      ) : (
        <>
          <span style={{ color: '#c9a84c' }}>このページ</span> 30日 {fmt(m.pv30)} PV · 累計 {fmt(m.pvAll)} · AI流入{' '}
          {fmt(m.ai30)}
        </>
      )}
      <style>{`
        .ja-page-stat{position:fixed;right:16px;bottom:16px;z-index:39;padding:6px 12px;border-radius:999px;
          background:rgba(10,11,16,0.88);border:1px solid rgba(201,168,76,0.35);color:#e8e2d4;
          font-size:11px;line-height:1.4;letter-spacing:0.02em;pointer-events:auto;
          -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
        @media (max-width:1023px){.ja-page-stat{bottom:calc(env(safe-area-inset-bottom,0px) + 72px);right:16px;}}
      `}</style>
    </div>
  );
}

export default function PageStat({ metrics }: { metrics: JaPageMetrics | null }) {
  const pathname = usePathname();
  if (!metrics || !pathname) return null;
  const m = metrics[pagePathKey(pathname)] ?? { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 };
  return <PageStatPill m={m} />;
}
