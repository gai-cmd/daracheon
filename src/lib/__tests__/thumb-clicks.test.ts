// @vitest-environment jsdom
import crypto from 'crypto';
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** SPEC-20261216-thumb-clicks: click tracking, the admin-only click API and the tagged surfaces. */

const h = vi.hoisted(() => ({ cookie: undefined as string | undefined, clicks: null as unknown }));
vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined) }),
}));

import { tagBodyImages } from '@/components/analytics/BodyImageClicks';
import { clickLabel } from '@/components/analytics/ClickStat';
import ClickTracker, { MAX_TRACK_ID, normTrackId, sendClick, trackId } from '@/components/analytics/ClickTracker';
import { CLICK_CONTENT_TYPE, CLICK_EVENT_NAME, fetchContentClicks } from '@/lib/ga4';
import { CLICK_METRICS_SINCE, toClickMap } from '@/lib/ja/page-metrics';
import { describeClickId } from '@/lib/click-ids';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('click tracker (AC-1)', () => {
  it('finds the nearest data-track-id and ignores untracked clicks', () => {
    document.body.innerHTML = '<button data-track-id="ko:feed:yt:abc"><span id="in">x</span></button><p id="out">y</p>';
    expect(trackId(document.getElementById('in'))).toBe('ko:feed:yt:abc');
    expect(trackId(document.getElementById('out'))).toBeNull();
    expect(trackId(null)).toBeNull();
  });

  it('sends select_content on click and on a tagged video play, and nothing without gtag', async () => {
    expect(() => sendClick('x')).not.toThrow();
    const gtag = vi.fn();
    vi.stubGlobal('gtag', gtag);
    document.body.innerHTML =
      '<div id="root"></div><button data-track-id="ko:naver-live:scene:a"><i id="in"></i></button><p id="out"></p><video data-track-id="ko:naver-live:film"></video><video id="plain"></video>';
    const root = createRoot(document.getElementById('root')!);
    await act(async () => root.render(createElement(ClickTracker)));

    document.getElementById('in')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.getElementById('out')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.querySelector('video[data-track-id]')!.dispatchEvent(new Event('play'));
    document.getElementById('plain')!.dispatchEvent(new Event('play'));

    expect(gtag.mock.calls).toEqual([
      ['event', 'select_content', { content_type: 'thumb', content_id: 'ko:naver-live:scene:a' }],
      ['event', 'select_content', { content_type: 'thumb', content_id: 'ko:naver-live:film' }],
    ]);
    await act(async () => root.unmount());
  });
});

describe('long ids (AC-1)', () => {
  it('fit GA4\'s 100-character limit and stay distinct by their file name', () => {
    const base = 'ja:media:video:pv-0-https://example.invalid/uploads/factory-footage/';
    const a = normTrackId(`${base}harvest-agarwood-aaaaaaaaaaaaaaaaaaaaaaaaaaaa.mp4`);
    const b = normTrackId(`${base}harvest-agarwood-bbbbbbbbbbbbbbbbbbbbbbbbbbbb.mp4`);
    expect(a.length).toBe(MAX_TRACK_ID);
    expect(a.startsWith('ja:media:video:')).toBe(true);
    expect(a).not.toBe(b);
    expect(normTrackId('ko:feed:yt:abc')).toBe('ko:feed:yt:abc');
  });
});

describe('GA4 click report (AC-2)', () => {
  const ENV = ['GA4_PROPERTY_ID', 'GA4_SERVICE_ACCOUNT_EMAIL', 'GA4_PRIVATE_KEY', 'GA4_IMPERSONATE_SUBJECT'] as const;
  const saved: Partial<Record<(typeof ENV)[number], string | undefined>> = {};
  const { privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  beforeEach(() => {
    for (const k of ENV) saved[k] = process.env[k];
    process.env.GA4_PROPERTY_ID = '000000000';
    process.env.GA4_SERVICE_ACCOUNT_EMAIL = 'test-sa@example.invalid';
    process.env.GA4_PRIVATE_KEY = privateKey;
    delete process.env.GA4_IMPERSONATE_SUBJECT;
  });
  afterEach(() => {
    for (const k of ENV) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it('asks for select_content/thumb eventCount by contentId over 30 days and since launch', async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('https://oauth2.googleapis.com/token')) {
          return new Response(JSON.stringify({ access_token: 't' }), { status: 200 });
        }
        bodies.push(JSON.parse(String(init?.body)));
        const r = (id: string, range: string, v: string) => ({
          dimensionValues: [{ value: id }, { value: range }],
          metricValues: [{ value: v }],
        });
        return new Response(
          JSON.stringify({ rows: [r('ko:a', 'date_range_0', '3'), r('ko:a', 'date_range_1', '5'), r('(not set)', 'date_range_0', '9')] }),
          { status: 200 },
        );
      }),
    );
    const report = await fetchContentClicks({ since: CLICK_METRICS_SINCE });
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({
      dimensions: [{ name: 'contentId' }],
      metrics: [{ name: 'eventCount' }],
      dateRanges: [
        { startDate: '30daysAgo', endDate: 'today' },
        { startDate: CLICK_METRICS_SINCE, endDate: 'today' },
      ],
      dimensionFilter: {
        andGroup: {
          expressions: [
            { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: CLICK_EVENT_NAME } } },
            { filter: { fieldName: 'contentType', stringFilter: { matchType: 'EXACT', value: CLICK_CONTENT_TYPE } } },
          ],
        },
      },
    });
    expect(toClickMap(report)).toEqual({ 'ko:a': { c30: 3, cAll: 5 } });
    // The tracker's client-side constants must match the server query.
    expect([CLICK_EVENT_NAME, CLICK_CONTENT_TYPE]).toEqual(['select_content', 'thumb']);
  });
});

describe('admin click API (AC-2)', () => {
  beforeEach(() => {
    h.cookie = undefined;
    h.clicks = { 'ko:a': { c30: 1, cAll: 2 } };
  });

  async function call() {
    vi.resetModules();
    vi.doMock('@/lib/ja/page-metrics', async (orig) => ({
      ...(await orig<typeof import('@/lib/ja/page-metrics')>()),
      getClickMetrics: async () => h.clicks,
    }));
    const { GET } = await import('@/app/api/admin/click-stats/route');
    return GET();
  }

  it('refuses without an admin session', async () => {
    const res = await call();
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain('c30');
  });
  it('gives an admin the click map, or null when GA4 is unavailable', async () => {
    const { createSessionToken } = await import('@/lib/auth');
    h.cookie = await createSessionToken({ email: 'a@example.invalid', role: 'admin' });
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.json()).toEqual({ success: true, clicks: { 'ko:a': { c30: 1, cAll: 2 } } });
    h.clicks = null;
    expect(await (await call()).json()).toEqual({ success: true, clicks: null });
  });
});

describe('click label (AC-3)', () => {
  it('speaks the page language', () => {
    expect(clickLabel('ko:feed:yt:a', { c30: 1200, cAll: 3400 })).toBe('클릭 30일 1,200 · 누적 3,400');
    expect(clickLabel('ja:feed:yt:a', { c30: 1, cAll: 2 })).toBe('クリック 30日 1 · 累計 2');
  });
});

describe('tagged surfaces (AC-3)', () => {
  const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  it.each([
    ['../../app/naver-live/PromoFilm.tsx', 'ko'],
    ['../../app/ja/naver-live/_components/PromoFilm.tsx', 'ja'],
  ])('%s tags the film and each scene', (file, loc) => {
    const s = src(file);
    expect(s).toContain(`data-track-id="${loc}:naver-live:film"`);
    expect(s).toContain(`\`${loc}:naver-live:scene:`);
    expect(s).toContain('data-track-id={sceneId(s.src)}');
    expect(s).toContain('<ClickStat id={sceneId(s.src)} />');
  });
  it.each([
    ['../../app/BentoClient.tsx', 'ko'],
    ['../../app/ja/_home/BentoClientJa.tsx', 'ja'],
  ])('%s tags every news card', (file, loc) => {
    const s = src(file);
    expect(s).toContain(`\`${loc}:feed:`);
    expect(s.match(/data-track-id=\{trackId\}/g)).toHaveLength(2);
    expect(s).toContain('<ClickStat id={trackId} />');
  });
  it.each([
    ['../../app/BentoClient.tsx', 'ko', ['home:yt', 'home:ch', 'home:ig']],
    ['../../app/ja/_home/BentoClientJa.tsx', 'ja', ['home:yt', 'home:ch', 'home:ig']],
    ['../../app/products/ProductsClient.tsx', 'ko', ['products']],
    ['../../app/ja/products/_components/ProductsClient.tsx', 'ja', ['products']],
    ['../../app/blog/BlogCard.tsx', 'ko', ['blog']],
    ['../../app/ja/blog/_components/BlogCard.tsx', 'ja', ['blog']],
    ['../../app/videos/VideoGrid.tsx', 'ko', ['videos']],
    ['../../app/ja/videos/_components/VideoGrid.tsx', 'ja', ['videos']],
    ['../../app/media/MediaGallery.tsx', 'ko', ['media:video']],
    ['../../app/ja/media/_components/MediaGallery.tsx', 'ja', ['media:video']],
    ['../../app/media/FieldJournal.tsx', 'ko', ['media:field']],
    ['../../app/ja/media/_components/FieldJournal.tsx', 'ja', ['media:field']],
    ['../../app/page.tsx', 'ko', ['home:prod']],
    ['../../app/ja/page.tsx', 'ja', ['home:prod']],
  ])('%s tags its thumbnails and shows their clicks (REQ-6)', (file, loc, surfaces) => {
    const s = src(file);
    for (const surface of surfaces) {
      expect(s).toContain(`data-track-id={\`${loc}:${surface}:`);
      expect(s).toContain(`<ClickStat id={\`${loc}:${surface}:`);
    }
  });
  it.each([
    ['../../app/products/[slug]/ImageGallery.tsx', ['${trackKey}:main', '${trackKey}:img:${idx + 1}']],
    ['../../app/ja/products/_components/ImageGallery.tsx', ['${trackKey}:main', '${trackKey}:img:${idx + 1}']],
  ])('%s tags the main image and every gallery thumb (REQ-7)', (file, ids) => {
    const s = src(file);
    for (const id of ids) {
      expect(s).toContain(`data-track-id={trackKey ? \`${id}\` : undefined}`);
      expect(s).toContain(`<ClickStat id={\`${id}\`}`);
    }
  });
  it.each([
    ['../../app/products/[slug]/page.tsx', 'ko', ['product-related']],
    ['../../app/ja/products/[slug]/page.tsx', 'ja', ['product-related']],
    ['../../app/blog/[slug]/page.tsx', 'ko', ['post-rail']],
    ['../../app/ja/blog/[slug]/page.tsx', 'ja', ['post-rail']],
    ['../../app/media/[id]/page.tsx', 'ko', ['media-item', 'media-related']],
    ['../../app/ja/media/[id]/page.tsx', 'ja', ['media-item', 'media-related']],
  ])('%s tags its detail images (REQ-7)', (file, loc, surfaces) => {
    const s = src(file);
    for (const surface of surfaces) {
      expect(s).toContain(`data-track-id={\`${loc}:${surface}:`);
      expect(s).toContain(`<ClickStat id={\`${loc}:${surface}:`);
    }
    if (file.includes('/products/')) expect(s).toContain(`trackKey={\`${loc}:product:\${product.slug}\`}`);
    if (file.includes('/blog/')) {
      expect(s).toContain(`data-track-id={\`${loc}:post:\${post.slug}:cover\`}`);
      expect(s).toContain(`data-track-body={\`${loc}:post:\${post.slug}:body\`}`);
      expect(s).toContain(`<BodyImageClicks prefix={\`${loc}:post:\${post.slug}:body\`} />`);
    }
  });
  it('numbers body images in page order and keeps existing ids', () => {
    document.body.innerHTML = '<div id="b"><p><img src="a.jpg"></p><img src="b.jpg" data-track-id="keep"><img src="c.jpg"></div>';
    expect(tagBodyImages(document.getElementById('b')!, 'ko:post:x:body')).toEqual([
      'ko:post:x:body:1',
      'keep',
      'ko:post:x:body:3',
    ]);
    expect(document.querySelector('img')!.getAttribute('data-track-id')).toBe('ko:post:x:body:1');
  });
  it('mounts the tracker in the root layout', () => {
    expect(src('../../app/layout.tsx')).toContain('<ClickTracker />');
  });
});

describe('admin click list (AC-7)', () => {
  const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  it.each([
    ['ko:naver-live:scene:agallocha', 'ko', 'naver-live', 'agallocha', '장면', '/naver-live'],
    ['ja:naver-live:film', 'ja', 'naver-live', '대표 영상', '', '/ja/naver-live'],
    ['ko:feed:yt:abc', 'ko', 'feed', 'abc', '유튜브', 'https://www.youtube.com/watch?v=abc'],
    ['ja:feed:blog:my-post', 'ja', 'feed', 'my-post', '블로그', '/ja/blog/my-post'],
    ['ko:home:ig:123', 'ko', 'home-ig', '123', '', null],
    ['ja:home:prod:oil', 'ja', 'home-prod', 'oil', '', '/ja/products/oil'],
    ['ko:products:oil', 'ko', 'products', 'oil', '', '/products/oil'],
    ['ja:product:oil:main', 'ja', 'product', 'oil', '대표 이미지', '/ja/products/oil'],
    ['ko:product:oil:img:3', 'ko', 'product', 'oil', '갤러리 3번', '/products/oil'],
    ['ko:post:my-post:body:2', 'ko', 'post', 'my-post', '본문 2번째 이미지', '/blog/my-post'],
    ['ko:post:my-post:cover', 'ko', 'post', 'my-post', '커버', '/blog/my-post'],
    ['ko:post-rail:other', 'ko', 'post-rail', 'other', '', '/blog/other'],
    ['ja:videos:xyz', 'ja', 'videos', 'xyz', '', 'https://www.youtube.com/watch?v=xyz'],
    ['ko:media:field:f1', 'ko', 'media-field', 'f1', '', null],
    ['ko:media-related:m1', 'ko', 'media-related', 'm1', '', null],
    ['weird', null, '기타', 'weird', '', null],
  ])('%s', (id, locale, surface, item, part, href) => {
    expect(describeClickId(id)).toMatchObject({ locale, surface, item, part, href });
  });
  it('is an admin screen linked from the sidebar, reading the admin-only API', () => {
    const page = src('../../app/admin/(dashboard)/clicks/page.tsx');
    expect(page).toContain("fetch('/api/admin/click-stats'");
    expect(page).toContain('describeClickId');
    expect(src('../../components/admin/AdminSidebar.tsx')).toContain("href: '/admin/clicks'");
  });
});

describe('home product rail view bars (AC-3)', () => {
  const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  it('the Korean home shows product view bars to admins only, like the Japanese home', () => {
    const s = src('../../app/page.tsx');
    expect(s).toContain('getKoPageMetricsForAdmin()');
    expect(s).not.toContain('getKoPageMetrics(');
    expect(s).toContain('<ViewBar {...productBars[p.slug]} locale="ko" />');
  });
});
