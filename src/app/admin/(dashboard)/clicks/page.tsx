'use client';

import { useEffect, useMemo, useState } from 'react';
import { SURFACE_LABELS, describeClickId, type ClickLocale } from '@/lib/click-ids';

/**
 * SPEC-20261216-thumb-clicks: all recorded thumbnail and image clicks in one list.
 * Reads the same admin-only API as the per-thumbnail lines (/api/admin/click-stats).
 */

type ClickMap = Record<string, { c30: number; cAll: number }>;
type SortKey = 'c30' | 'cAll';

const LOCALE_LABEL: Record<ClickLocale, string> = { ko: '한국어', ja: '일본어' };
const fmt = (n: number) => n.toLocaleString('ko-KR');

export default function ClicksPage() {
  const [map, setMap] = useState<ClickMap | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [locale, setLocale] = useState<'all' | ClickLocale>('all');
  const [surface, setSurface] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('c30');

  useEffect(() => {
    let live = true;
    fetch('/api/admin/click-stats', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const d = (await r.json()) as { clicks?: ClickMap | null };
        if (!live) return;
        setMap(d.clicks ?? null);
        setState(d.clicks ? 'ready' : 'unavailable');
      })
      .catch(() => live && setState('error'));
    return () => {
      live = false;
    };
  }, []);

  const rows = useMemo(
    () => Object.entries(map ?? {}).map(([id, m]) => ({ id, ...m, ...describeClickId(id) })),
    [map],
  );
  const surfaces = useMemo(() => {
    const present = new Set(rows.map((r) => r.surface));
    const known = Object.keys(SURFACE_LABELS).filter((s) => present.has(s));
    return [...known, ...[...present].filter((s) => !(s in SURFACE_LABELS)).sort()];
  }, [rows]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => (locale === 'all' || r.locale === locale) && (surface === 'all' || r.surface === surface))
      .filter((r) => !q || `${r.id} ${r.item} ${r.part} ${r.surfaceLabel}`.toLowerCase().includes(q))
      .sort((a, b) => b[sort] - a[sort] || b[sort === 'c30' ? 'cAll' : 'c30'] - a[sort === 'c30' ? 'cAll' : 'c30'] || a.id.localeCompare(b.id));
  }, [rows, locale, surface, query, sort]);
  const total = shown.reduce((t, r) => ({ c30: t.c30 + r.c30, cAll: t.cAll + r.cAll }), { c30: 0, cAll: 0 });

  const sortHead = (key: SortKey, label: string) => (
    <th className="px-4 py-2 text-right font-medium">
      <button
        type="button"
        onClick={() => setSort(key)}
        className={sort === key ? 'text-gray-900 underline underline-offset-4' : 'text-gray-500 hover:text-gray-800'}
      >
        {label}
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">
          사이트 썸네일·이미지 클릭과 영상 재생을 모아 봅니다. 클릭이 기록된 항목만 보이고, GA4 집계에 몇 시간~하루가 걸립니다.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row">
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as 'all' | ClickLocale)}
          className="rounded-md border border-gray-200 px-3 py-2 text-sm"
          aria-label="언어판"
        >
          <option value="all">전체 언어판</option>
          <option value="ko">한국어</option>
          <option value="ja">일본어</option>
        </select>
        <select
          value={surface}
          onChange={(e) => setSurface(e.target.value)}
          className="rounded-md border border-gray-200 px-3 py-2 text-sm"
          aria-label="위치"
        >
          <option value="all">전체 위치</option>
          {surfaces.map((s) => (
            <option key={s} value={s}>
              {SURFACE_LABELS[s] ?? s}
            </option>
          ))}
        </select>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="제품·글 주소, 영상 ID로 찾기"
          className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm"
        />
      </div>

      {state === 'loading' && (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-center text-sm text-gray-400">불러오는 중…</div>
      )}
      {state === 'error' && (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          클릭 수를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.
        </div>
      )}
      {state === 'unavailable' && (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          지금은 GA4에서 클릭 수를 가져올 수 없습니다. 잠시 뒤 다시 확인해 주세요.
        </div>
      )}
      {state === 'ready' && shown.length === 0 && (
        <div className="rounded-lg border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          {rows.length === 0 ? '아직 기록된 클릭이 없습니다.' : '조건에 맞는 항목이 없습니다.'}
        </div>
      )}
      {state === 'ready' && shown.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm" data-click-list>
            <thead className="border-b border-gray-200 bg-gray-50 text-xs">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-gray-500">위치</th>
                <th className="px-4 py-2 text-left font-medium text-gray-500">항목</th>
                {sortHead('c30', '30일')}
                {sortHead('cAll', '누적')}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-4 py-2 align-top text-gray-600">
                    {r.locale && (
                      <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-[0.68rem] text-gray-600">
                        {LOCALE_LABEL[r.locale]}
                      </span>
                    )}
                    {r.surfaceLabel}
                  </td>
                  <td className="max-w-[28rem] px-4 py-2 align-top">
                    <div className="truncate text-gray-900" title={r.id}>
                      {r.href ? (
                        <a href={r.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          {r.item}
                        </a>
                      ) : (
                        r.item
                      )}
                    </div>
                    {r.part && <div className="text-xs text-gray-500">{r.part}</div>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right align-top tabular-nums text-gray-900">{fmt(r.c30)}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-right align-top tabular-nums text-gray-600">{fmt(r.cAll)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
              <tr>
                <td className="px-4 py-2" colSpan={2}>
                  {fmt(shown.length)}개 항목 합계
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{fmt(total.c30)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{fmt(total.cAll)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
