import { unstable_cache } from 'next/cache';
import {
  fetchContentClicks,
  fetchJaPageMetrics,
  getGa4Config,
  type Ga4JaPageMetricsReport,
  type Ga4PathValue,
} from '@/lib/ga4';

/**
 * 일본어판 목록 카드의 조회수·AI 유입 지표 (SPEC-20261215-ja-view-bar).
 * GA4 Data API 를 unstable_cache 로 1시간 묶고, 실패는 캐시하지 않으며 5분 동안 다시 부르지 않는다.
 */

/**
 * GA4 sessionSource 에 PARTIAL_REGEXP(대소문자 무시)로 거는 AI 서비스 출처 정규식(RE2).
 * @cc:later AI 서비스가 늘거나 출처 표기가 바뀌면 이 목록을 손본다.
 */
export const AI_SOURCE_PATTERN =
  'chatgpt|chat\\.openai\\.com|perplexity|gemini\\.google|bard\\.google|claude\\.ai|copilot\\.microsoft|deepseek|grok|meta\\.ai|mistral';

/** 일본어판 공개일 — 누적 기간의 시작. */
export const JA_METRICS_SINCE = '2026-12-14';

/** 한국어판 누적 기간의 시작 (SPEC-20261216-ko-view-bar). */
export const KO_METRICS_SINCE = '2025-01-01';

interface MetricsSource {
  label: string;
  cacheKey: string[];
  cacheTag: string;
  prefix: string;
  since: string;
  limit: number;
}

const JA_SOURCE: MetricsSource = {
  label: 'ja',
  cacheKey: ['ga4', 'ja-page-metrics', 'v1'],
  cacheTag: 'ga4:ja-page-metrics',
  prefix: '/ja/',
  since: JA_METRICS_SINCE,
  limit: 1000,
};

// 한국어판은 경로 접두사가 없어 '/' 전체를 받는다(/ja 행도 섞이지만 키가 달라 쓰이지 않는다).
// 운영 기간이 길어 경로가 많으므로 행 한도를 넉넉히 둔다.
const KO_SOURCE: MetricsSource = {
  label: 'ko',
  cacheKey: ['ga4', 'ko-page-metrics', 'v1'],
  cacheTag: 'ga4:ko-page-metrics',
  prefix: '/',
  since: KO_METRICS_SINCE,
  limit: 20000,
};
const CACHE_REVALIDATE_S = 3600;
const FETCH_TIMEOUT_MS = 3000;
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000;

export interface JaPageMetric {
  pv30: number;
  ai30: number;
  pvAll: number;
  aiAll: number;
}

export type JaPageMetrics = Record<string, JaPageMetric>;

/** 쿼리·해시 제거, 안전한 decodeURIComponent, 끝 슬래시 제거. GA4 경로와 카드 href 양쪽에 쓴다. */
export function normalizeGaPath(raw: string): string {
  let p = raw.split('#')[0].split('?')[0];
  try {
    p = decodeURIComponent(p);
  } catch {
    // 잘못된 인코딩은 원문 그대로 둔다.
  }
  while (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p;
}

/** GA4 보고서를 정규화된 경로별 지표로 합산한다. */
export function toMetricMap(report: Ga4JaPageMetricsReport): JaPageMetrics {
  const out: JaPageMetrics = {};
  const add = (rows: Ga4PathValue[], field: keyof JaPageMetric) => {
    for (const { path, value } of rows) {
      const key = normalizeGaPath(path);
      const m = (out[key] ??= { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 });
      m[field] += value;
    }
  };
  add(report.pageViews.last30, 'pv30');
  add(report.aiSessions.last30, 'ai30');
  add(report.pageViews.sinceLaunch, 'pvAll');
  add(report.aiSessions.sinceLaunch, 'aiAll');
  return out;
}

/** 최댓값 대비 선형 비율(0–1). 최댓값이 0 이하면 모두 0. */
export function toRatios(values: Record<string, number>): Record<string, number> {
  const max = Math.max(0, ...Object.values(values));
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(values)) out[k] = max > 0 ? Math.max(0, v) / max : 0;
  return out;
}

/** keys(화면에 보이는 목록)만 골라 그 안의 최댓값 기준으로 비율을 다시 계산한다. 없는 키는 0. */
export function rescale(values: Record<string, number>, keys: readonly string[]): Record<string, number> {
  const subset: Record<string, number> = {};
  for (const k of keys) subset[k] = values[k] ?? 0;
  return toRatios(subset);
}

// 원천(ja·ko)별 실패 시각. 한 원천의 실패가 다른 원천의 지표를 끄지 않게 따로 둔다.
const failedAt = new Map<string, number>();

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`GA4 timeout after ${ms}ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

function inCooldown(src: MetricsSource): boolean {
  const at = failedAt.get(src.label);
  return at !== undefined && Date.now() - at < FAILURE_COOLDOWN_MS;
}

async function loadUncached(src: MetricsSource): Promise<JaPageMetrics> {
  // 실패·타임아웃은 throw 해서 unstable_cache 가 저장하지 않게 한다 (db.ts blobReadRaw 와 같은 방식).
  // @cc:careful 쿨다운은 여기서도 검사·기록한다. 만료된 캐시 항목은 Next 가 백그라운드에서
  // 이 함수를 다시 부르고 오류를 삼키므로, getJaPageMetrics 의 catch 만으로는 쿨다운이 걸리지 않는다.
  if (inCooldown(src)) throw new Error('GA4 failure cooldown');
  try {
    const report = await withTimeout(
      fetchJaPageMetrics({
        prefix: src.prefix,
        since: src.since,
        aiSourcePattern: AI_SOURCE_PATTERN,
        limit: src.limit,
      }),
      FETCH_TIMEOUT_MS,
    );
    console.info(`[ga4] ${src.label} page metrics fetched`);
    return toMetricMap(report);
  } catch (err) {
    failedAt.set(src.label, Date.now());
    throw err;
  }
}

async function getPageMetrics(src: MetricsSource): Promise<JaPageMetrics | null> {
  if (!getGa4Config().ready) return null;
  if (inCooldown(src)) return null;
  try {
    const cached = unstable_cache(() => loadUncached(src), src.cacheKey, {
      revalidate: CACHE_REVALIDATE_S,
      tags: [src.cacheTag],
    });
    const metrics = await cached();
    failedAt.delete(src.label);
    return metrics;
  } catch (err) {
    failedAt.set(src.label, Date.now());
    console.warn(`[ga4] ${src.label} page metrics unavailable:`, err instanceof Error ? err.message : err);
    return null;
  }
}

/** /ja 경로별 지표. GA4 미설정·실패·타임아웃·쿨다운 중이면 null (throw 하지 않음). */
export function getJaPageMetrics(): Promise<JaPageMetrics | null> {
  return getPageMetrics(JA_SOURCE);
}

/** 한국어판 경로별 지표 (SPEC-20261216-ko-view-bar). 실패 처리는 getJaPageMetrics 와 같다. */
export function getKoPageMetrics(): Promise<JaPageMetrics | null> {
  return getPageMetrics(KO_SOURCE);
}

// ── SPEC-20261216-page-summary: admin-only site total and per-page list ──

export type SummaryLocale = 'ja' | 'ko';

export interface PageSummaryRow extends JaPageMetric {
  path: string;
}

export interface PageSummary {
  locale: SummaryLocale;
  total: JaPageMetric;
  pageCount: number;
  pages: PageSummaryRow[];
}

const KO_SUMMARY_EXCLUDE = ['/ja', '/admin', '/api', '/partner', '/console'];
export const SUMMARY_TOP = 100;

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Which paths count toward a locale's total: /ja for ja; everything else but admin/internal areas for ko. */
export function isSummaryPath(locale: SummaryLocale, path: string): boolean {
  // '//host' would be a protocol-relative link to another site in the admin list.
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (locale === 'ja') return under(path, '/ja');
  return !KO_SUMMARY_EXCLUDE.some((p) => under(path, p));
}

/** Sum every matching path and keep the top rows by 30-day views (then cumulative views, then path). */
export function summarizePages(metrics: JaPageMetrics, locale: SummaryLocale, top = SUMMARY_TOP): PageSummary {
  const total: JaPageMetric = { pv30: 0, ai30: 0, pvAll: 0, aiAll: 0 };
  const rows: PageSummaryRow[] = [];
  for (const [path, m] of Object.entries(metrics)) {
    if (!isSummaryPath(locale, path)) continue;
    total.pv30 += m.pv30;
    total.ai30 += m.ai30;
    total.pvAll += m.pvAll;
    total.aiAll += m.aiAll;
    rows.push({ path, ...m });
  }
  rows.sort((a, b) => b.pv30 - a.pv30 || b.pvAll - a.pvAll || a.path.localeCompare(b.path));
  return { locale, total, pageCount: rows.length, pages: rows.slice(0, top) };
}

// ── SPEC-20261216-thumb-clicks: thumbnail clicks and video plays by content_id ──

/** The day the click tracker went live: start of the cumulative count. */
export const CLICK_METRICS_SINCE = '2026-12-16';
const CLICK_LABEL = 'click';
const CLICK_REVALIDATE_S = 600;

export interface ClickMetric {
  c30: number;
  cAll: number;
}

export type ClickMetrics = Record<string, ClickMetric>;

/** Merge the two GA4 ranges into one map keyed by content_id. */
export function toClickMap(report: { last30: Ga4PathValue[]; sinceLaunch: Ga4PathValue[] }): ClickMetrics {
  const out: ClickMetrics = {};
  const add = (rows: Ga4PathValue[], field: keyof ClickMetric) => {
    for (const { path: id, value } of rows) {
      if (!id || id === '(not set)') continue;
      (out[id] ??= { c30: 0, cAll: 0 })[field] += value;
    }
  };
  add(report.last30, 'c30');
  add(report.sinceLaunch, 'cAll');
  return out;
}

async function loadClicksUncached(): Promise<ClickMetrics> {
  const at = failedAt.get(CLICK_LABEL);
  if (at !== undefined && Date.now() - at < FAILURE_COOLDOWN_MS) throw new Error('GA4 failure cooldown');
  try {
    const report = await withTimeout(fetchContentClicks({ since: CLICK_METRICS_SINCE }), FETCH_TIMEOUT_MS);
    console.info('[ga4] click metrics fetched');
    return toClickMap(report);
  } catch (err) {
    failedAt.set(CLICK_LABEL, Date.now());
    throw err;
  }
}

/** Clicks per content_id. null when GA4 is not set up, fails, times out or is cooling down. */
export async function getClickMetrics(): Promise<ClickMetrics | null> {
  if (!getGa4Config().ready) return null;
  const at = failedAt.get(CLICK_LABEL);
  if (at !== undefined && Date.now() - at < FAILURE_COOLDOWN_MS) return null;
  try {
    const cached = unstable_cache(loadClicksUncached, ['ga4', 'click-metrics', 'v1'], {
      revalidate: CLICK_REVALIDATE_S,
      tags: ['ga4:click-metrics'],
    });
    const m = await cached();
    failedAt.delete(CLICK_LABEL);
    return m;
  } catch (err) {
    failedAt.set(CLICK_LABEL, Date.now());
    console.warn('[ga4] click metrics unavailable:', err instanceof Error ? err.message : err);
    return null;
  }
}
