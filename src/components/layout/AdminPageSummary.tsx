'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { PageSummary, SummaryLocale } from '@/lib/ja/page-metrics';
import { pagePathKey } from '@/app/ja/_components/PageStat';

/**
 * SPEC-20261216-page-summary: admin-only site total, fixed just above the "this page" pill,
 * that expands into the per-page list. Visitors get 401 from the API and see nothing.
 * Labels are Korean on both sites because only admins see it.
 */

const DENIED_KEY = 'zl:page-summary:denied';
const OPEN_KEY = 'zl:page-summary:open';
/** After a 401 the tab waits this long before asking again, so public /ja visitors don't call it on every page. */
export const DENY_TTL_MS = 10 * 60 * 1000;

const fmt = (n: number) => n.toLocaleString('en-US');

export function summaryLocale(key: string): SummaryLocale {
  return key === '/ja' || key.startsWith('/ja/') ? 'ja' : 'ko';
}

function store(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/** Shared with KoPageStat: true while the tab is in the deny window after a 401. */
export function deniedRecently(): boolean {
  const at = Number(store()?.getItem(DENIED_KEY) ?? 0);
  return at > 0 && Date.now() - at < DENY_TTL_MS;
}

/** Start the deny window (after a 401 from an admin metrics API). */
export function markDenied(): void {
  try {
    store()?.setItem(DENIED_KEY, String(Date.now()));
  } catch {
    // storage full or blocked: just ask again next time
  }
}

/** Lift the deny window (an admin just reached /admin, so the session exists now). */
export function clearDenied(): void {
  try {
    store()?.removeItem(DENIED_KEY);
  } catch {
    // nothing to clear
  }
}

/** True on signed-in admin screens: every /admin path except the login and reset pages. */
export function isAdminScreen(key: string): boolean {
  if (!(key === '/admin' || key.startsWith('/admin/'))) return false;
  return !['/admin/login', '/admin/password-reset', '/admin/sso-handoff'].some((p) => key === p || key.startsWith(`${p}/`));
}

/**
 * Mounted outside ChromeGate: an admin who got 401 on a public page before signing in
 * reaches /admin after login, which clears the wait so metrics show right away.
 */
export function MetricsDenyReset() {
  const pathname = usePathname();
  const key = pathname ? pagePathKey(pathname) : null;
  useEffect(() => {
    if (key && isAdminScreen(key)) clearDenied();
  }, [key]);
  return null;
}

const loaded: Partial<Record<SummaryLocale, Promise<PageSummary | null>>> = {};

/** For tests: forget the per-tab summaries. */
export function resetSummaryCache(): void {
  delete loaded.ja;
  delete loaded.ko;
}

/** One request per locale per page load; a failure is not kept, so the next page tries again. */
export function loadSummary(locale: SummaryLocale): Promise<PageSummary | null> {
  if (deniedRecently()) return Promise.resolve(null);
  const hit = loaded[locale];
  if (hit) return hit;
  const p = fetch(`/api/admin/page-summary?locale=${locale}`, { cache: 'no-store' })
    .then(async (r) => {
      if (r.status === 401 || r.status === 403) {
        markDenied();
        return null;
      }
      if (!r.ok) return null;
      const d = (await r.json()) as { summary?: PageSummary | null };
      return d?.summary ?? null;
    })
    .catch(() => null)
    .then((s) => {
      if (!s) delete loaded[locale];
      return s;
    });
  loaded[locale] = p;
  return p;
}

/** Panel tabs: both sites, so an admin on either one can see the other. */
export const SUMMARY_TABS: { locale: SummaryLocale; label: string }[] = [
  { locale: 'ko', label: '한국어' },
  { locale: 'ja', label: '일본어' },
];

export default function AdminPageSummary() {
  const pathname = usePathname();
  const key = pathname ? pagePathKey(pathname) : null;
  const locale = key ? summaryLocale(key) : null;
  // Tab shown in the panel: starts on the page's own site, the admin can switch to the other one.
  const [view, setView] = useState<SummaryLocale | null>(locale);
  const [summaries, setSummaries] = useState<Partial<Record<SummaryLocale, PageSummary>>>({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setView(locale);
  }, [locale]);

  useEffect(() => {
    setOpen(store()?.getItem(OPEN_KEY) === '1');
  }, []);

  useEffect(() => {
    if (!view) return;
    let live = true;
    loadSummary(view).then((s) => {
      if (live && s) setSummaries((m) => ({ ...m, [view]: s }));
    });
    return () => {
      live = false;
    };
  }, [view]);

  // While the other tab loads, keep showing what is already there.
  const summary = (view && summaries[view]) || (locale && summaries[locale]) || null;
  if (!summary) return null;
  const t = summary.total;
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      store()?.setItem(OPEN_KEY, next ? '1' : '0');
    } catch {
      // keep the in-memory state only
    }
  };

  return (
    <div className="zl-page-summary" data-page-summary={summary.locale}>
      {open && (
        <div className="zl-ps-list" role="region" aria-label="페이지별 조회수">
          <div className="zl-ps-tabs" role="tablist" aria-label="언어판">
            {SUMMARY_TABS.map((tab) => (
              <button
                key={tab.locale}
                type="button"
                role="tab"
                aria-selected={summary.locale === tab.locale}
                className={summary.locale === tab.locale ? 'zl-ps-tab zl-ps-tab-on' : 'zl-ps-tab'}
                onClick={() => setView(tab.locale)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="zl-ps-row zl-ps-head">
            <span>페이지</span>
            <span>30일</span>
            <span>누적</span>
            <span>AI</span>
          </div>
          {summary.pages.map((r) => (
            <Link
              key={r.path}
              href={r.path}
              className={`zl-ps-row${r.path === key ? ' zl-ps-cur' : ''}`}
              title={`${r.path} · AI 유입 누적 ${fmt(r.aiAll)}`}
            >
              <span className="zl-ps-path">{r.path}</span>
              <span>{fmt(r.pv30)}</span>
              <span>{fmt(r.pvAll)}</span>
              <span>{fmt(r.ai30)}</span>
            </Link>
          ))}
          <div className="zl-ps-foot">
            상위 {summary.pages.length} / 전체 {fmt(summary.pageCount)}페이지 · 30일 PV 순
          </div>
        </div>
      )}
      <button type="button" className="zl-ps-total" onClick={toggle} aria-expanded={open}>
        <span className="zl-ps-gold">{summary.locale === 'ja' ? '일본어판' : '한국어판'} 전체</span> 30일{' '}
        {fmt(t.pv30)} PV · 누적 {fmt(t.pvAll)} · AI 유입 {fmt(t.ai30)} <span className="zl-ps-gold">· {open ? '닫기' : '페이지별'}</span>
      </button>
      <style>{`
        .zl-page-summary{position:fixed;right:16px;bottom:54px;z-index:39;display:flex;flex-direction:column;
          align-items:flex-end;gap:6px;max-width:calc(100vw - 32px);font-size:11px;line-height:1.4;letter-spacing:0.02em;}
        @media (max-width:1023px){.zl-page-summary{bottom:calc(env(safe-area-inset-bottom,0px) + 110px);}}
        .zl-page-summary .zl-ps-total{padding:6px 12px;border-radius:999px;cursor:pointer;
          background:rgba(10,11,16,0.88);border:1px solid rgba(201,168,76,0.35);color:#e8e2d4 !important;
          font:inherit;letter-spacing:inherit;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
        .zl-page-summary .zl-ps-gold{color:#c9a84c;}
        .zl-page-summary .zl-ps-list{width:380px;max-width:100%;max-height:50vh;overflow:auto;padding:6px 0;
          border-radius:10px;background:rgba(10,11,16,0.94);border:1px solid rgba(201,168,76,0.35);
          -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
        .zl-page-summary .zl-ps-row{display:grid;grid-template-columns:minmax(0,1fr) 56px 64px 32px;gap:8px;
          padding:3px 12px;color:#e8e2d4 !important;text-decoration:none;font-variant-numeric:tabular-nums;}
        .zl-page-summary .zl-ps-row>span:not(:first-child){text-align:right;}
        .zl-page-summary a.zl-ps-row:hover{background:rgba(201,168,76,0.12);}
        .zl-page-summary .zl-ps-head{color:#c9a84c !important;border-bottom:1px solid rgba(201,168,76,0.2);
          padding-bottom:5px;margin-bottom:3px;}
        .zl-page-summary .zl-ps-cur{background:rgba(201,168,76,0.18);color:#c9a84c !important;}
        .zl-page-summary .zl-ps-path{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
        .zl-page-summary .zl-ps-tabs{display:flex;gap:4px;padding:2px 12px 6px;position:sticky;top:-6px;z-index:1;
          background:rgb(10,11,16);}
        .zl-page-summary .zl-ps-tab{flex:1;padding:4px 0;border-radius:6px;cursor:pointer;font:inherit;letter-spacing:inherit;
          background:transparent;border:1px solid rgba(201,168,76,0.25);color:#9a9384 !important;}
        .zl-page-summary .zl-ps-tab-on{background:rgba(201,168,76,0.18);border-color:rgba(201,168,76,0.6);color:#c9a84c !important;}
        .zl-page-summary .zl-ps-foot{padding:5px 12px 2px;color:#9a9384;border-top:1px solid rgba(201,168,76,0.2);
          margin-top:3px;}
      `}</style>
    </div>
  );
}
