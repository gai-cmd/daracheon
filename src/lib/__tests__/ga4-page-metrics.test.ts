import crypto from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * SPEC-20261215-ja-view-bar AC-3 (REQ-8, REQ-9)
 * fetchJaPageMetrics 가 runReport 두 번의 요청 본문에 차원·지표·필터·기간·limit 를 담고,
 * 응답 행을 기간별 { path, value } 로 나누는지 확인한다. 네트워크는 mock fetch 로 대신한다.
 * 키는 테스트 안에서 새로 만든다 — 이 저장소는 공개라 키 리터럴을 두지 않는다.
 */

vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

import { fetchJaPageMetrics } from '@/lib/ga4';
import { AI_SOURCE_PATTERN, JA_METRICS_SINCE } from '@/lib/ja/page-metrics';

const ENV_KEYS = ['GA4_PROPERTY_ID', 'GA4_SERVICE_ACCOUNT_EMAIL', 'GA4_PRIVATE_KEY', 'GA4_IMPERSONATE_SUBJECT'] as const;
const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};

const { privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

type Row = { dimensionValues: { value: string }[]; metricValues: { value: string }[] };
const row = (path: string, range: string, value: string): Row => ({
  dimensionValues: [{ value: path }, { value: range }],
  metricValues: [{ value }],
});

const reportBodies: Record<string, unknown>[] = [];

function installFetch(responses: { pagePath: Row[]; landingPage: Row[] }) {
  const fetchMock = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('https://oauth2.googleapis.com/token')) {
      return new Response(JSON.stringify({ access_token: 'test-token' }), { status: 200 });
    }
    if (url.includes(':runReport')) {
      const body = JSON.parse(String(init?.body)) as { dimensions: { name: string }[] };
      reportBodies.push(body);
      const dim = body.dimensions[0].name as 'pagePath' | 'landingPage';
      return new Response(JSON.stringify({ rows: responses[dim], rowCount: responses[dim].length }), { status: 200 });
    }
    return new Response('unexpected', { status: 500 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
  process.env.GA4_PROPERTY_ID = '000000000';
  process.env.GA4_SERVICE_ACCOUNT_EMAIL = 'test-sa@example.invalid';
  process.env.GA4_PRIVATE_KEY = privateKey;
  delete process.env.GA4_IMPERSONATE_SUBJECT;
  reportBodies.length = 0;
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  vi.unstubAllGlobals();
});

describe('fetchJaPageMetrics (SPEC-20261215-ja-view-bar AC-3)', () => {
  it('sends the REQ-8 page view report and the REQ-9 AI session report', async () => {
    const fetchMock = installFetch({ pagePath: [], landingPage: [] });
    await fetchJaPageMetrics({ prefix: '/ja/', since: JA_METRICS_SINCE, aiSourcePattern: AI_SOURCE_PATTERN });

    const runReportCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes(':runReport'));
    expect(runReportCalls).toHaveLength(2);
    expect(String(runReportCalls[0][0])).toBe(
      'https://analyticsdata.googleapis.com/v1beta/properties/000000000:runReport',
    );

    const dateRanges = [
      { startDate: '30daysAgo', endDate: 'yesterday' },
      { startDate: '2026-12-14', endDate: 'yesterday' },
    ];
    const pv = reportBodies.find((b) => (b.dimensions as { name: string }[])[0].name === 'pagePath');
    const ai = reportBodies.find((b) => (b.dimensions as { name: string }[])[0].name === 'landingPage');

    expect(pv).toEqual({
      dimensions: [{ name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }],
      dateRanges,
      dimensionFilter: {
        filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/ja/' } },
      },
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
      limit: 1000,
    });
    expect(ai).toEqual({
      dimensions: [{ name: 'landingPage' }],
      metrics: [{ name: 'sessions' }],
      dateRanges,
      dimensionFilter: {
        andGroup: {
          expressions: [
            { filter: { fieldName: 'landingPage', stringFilter: { matchType: 'BEGINS_WITH', value: '/ja/' } } },
            {
              filter: {
                fieldName: 'sessionSource',
                stringFilter: { matchType: 'PARTIAL_REGEXP', value: AI_SOURCE_PATTERN, caseSensitive: false },
              },
            },
          ],
        },
      },
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 1000,
    });
  });

  it('splits response rows by date range into { path, value }', async () => {
    installFetch({
      pagePath: [
        row('/ja/blog/a', 'date_range_0', '12'),
        row('/ja/blog/a', 'date_range_1', '20'),
        row('/ja/products/b', 'date_range_1', '3'),
        row('/ja/blog/ignored', 'something_else', '99'),
      ],
      landingPage: [row('/ja/blog/a', 'date_range_0', '2'), row('/ja/blog/a', 'date_range_1', '5')],
    });

    const report = await fetchJaPageMetrics({ prefix: '/ja/', since: JA_METRICS_SINCE, aiSourcePattern: AI_SOURCE_PATTERN });

    expect(report).toEqual({
      pageViews: {
        last30: [{ path: '/ja/blog/a', value: 12 }],
        sinceLaunch: [
          { path: '/ja/blog/a', value: 20 },
          { path: '/ja/products/b', value: 3 },
        ],
      },
      aiSessions: {
        last30: [{ path: '/ja/blog/a', value: 2 }],
        sinceLaunch: [{ path: '/ja/blog/a', value: 5 }],
      },
    });
  });

  it('returns empty lists when GA4 sends no rows', async () => {
    installFetch({ pagePath: [], landingPage: [] });
    const report = await fetchJaPageMetrics({ prefix: '/ja/', since: JA_METRICS_SINCE, aiSourcePattern: AI_SOURCE_PATTERN });
    expect(report).toEqual({
      pageViews: { last30: [], sinceLaunch: [] },
      aiSessions: { last30: [], sinceLaunch: [] },
    });
  });

  it('rejects when runReport fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) =>
        String(input).includes(':runReport')
          ? new Response('quota', { status: 429 })
          : new Response(JSON.stringify({ access_token: 't' }), { status: 200 }),
      ),
    );
    await expect(
      fetchJaPageMetrics({ prefix: '/ja/', since: JA_METRICS_SINCE, aiSourcePattern: AI_SOURCE_PATTERN }),
    ).rejects.toThrow(/HTTP 429/);
  });
});
