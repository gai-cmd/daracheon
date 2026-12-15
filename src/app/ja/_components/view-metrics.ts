import { normalizeGaPath, toRatios, type JaPageMetric, type JaPageMetrics } from '@/lib/ja/page-metrics';
import type { ViewBarProps } from './ViewBar';

/**
 * 목록 블록별 ViewBar 지표 (SPEC-20261215-ja-view-bar, 서버 전용).
 * page-metrics 값을 import 하므로 클라이언트 컴포넌트에서 부르지 않는다 — 서버에서 계산한 평범한 객체만 넘긴다.
 * entries 는 [key, 카드 href] 쌍이고, 결과는 key 로 찾는다.
 */

const ZERO_METRIC: JaPageMetric = { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 };

/** key 별 원시 지표. metrics 가 null(GA4 미설정·실패)이면 undefined — 바를 그리지 않는다. */
export function metricsByKey(
  entries: readonly (readonly [key: string, href: string])[],
  metrics: JaPageMetrics | null,
): Record<string, JaPageMetric> | undefined {
  if (!metrics) return undefined;
  const out: Record<string, JaPageMetric> = {};
  for (const [key, href] of entries) out[key] = { ...(metrics[normalizeGaPath(href)] ?? ZERO_METRIC) };
  return out;
}

/** 한 목록 블록의 바 지표. 비율은 그 블록 항목들 안의 최대 30일 조회수 기준이다. */
export function viewBarsByKey(
  entries: readonly (readonly [key: string, href: string])[],
  metrics: JaPageMetrics | null,
): Record<string, ViewBarProps> | undefined {
  const raw = metricsByKey(entries, metrics);
  if (!raw) return undefined;
  const ratios = toRatios(Object.fromEntries(Object.entries(raw).map(([k, m]) => [k, m.pv30])));
  return Object.fromEntries(Object.entries(raw).map(([k, m]) => [k, { ratio: ratios[k] ?? 0, ...m }]));
}
