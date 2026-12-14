'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavItem } from '@/data/navigation';
import { SMARTSTORE_PRODUCT_URL } from '@/data/store';
import { jaHref } from '@/lib/ja/href';
import { jaCategoryLabel, jaNavLabel } from './ja-labels';
import styles from '../Header.module.css';

/**
 * 일본어판(/ja) 헤더. 원본 Header 와 같은 마크업·CSS 를 쓰고 문구만 일본어로 바꾼다.
 * 메뉴 순서·링크는 어드민 메뉴(mainNav)를 그대로 따르고, 라벨은 경로로 일본어를 찾는다.
 * 언어 전환 버튼은 두지 않는다(오너가 URL 로만 확인).
 */
interface HeaderJaProps {
  mainNav: NavItem[];
  brandLogo?: string;
  productCategories?: { id: string; label: string }[];
}

const STATIC_PAGE_TABS_JA: Record<string, { key: string; label: string }[]> = {
  '/about-agarwood': [
    { key: '0', label: '沈香とは？' },
    { key: '1', label: '本物の沈香の見分け方' },
    { key: '2', label: '経典に記された沈香' },
    { key: '3', label: '文献に記された沈香' },
    { key: '4', label: '論文に見る沈香' },
    { key: '5', label: 'メディア掲載' },
  ],
  '/brand-story': [
    { key: '0', label: 'ブランドストーリー' },
    { key: '1', label: '各種認証' },
    { key: '2', label: '生産工程' },
    { key: '3', label: 'お召し上がり方・ご使用方法' },
  ],
  '/media': [
    { key: 'story', label: '沈香農場の物語' },
    { key: 'gallery', label: '動画・写真ギャラリー' },
  ],
};

// 원본 Header 와 같은 인라인 위치 고정 — CSS 모듈 로딩이 늦어도 메뉴가 보이게 한다.
const NAV_INLINE_STYLE: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  right: 0,
  left: 'var(--ai-panel-width, 0px)',
  zIndex: 9999,
  height: 72,
  background: 'rgba(10, 11, 16, 0.96)',
  backdropFilter: 'blur(24px)',
  WebkitBackdropFilter: 'blur(24px)',
  borderBottom: '1px solid rgba(212, 168, 67, 0.35)',
  boxShadow: '0 8px 24px -16px rgba(0, 0, 0, 0.6)',
};

export default function HeaderJa({ mainNav, brandLogo, productCategories = [] }: HeaderJaProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const items = mainNav.map((item) => ({
    key: item.href,
    href: item.href,
    jaPath: jaHref(item.href),
    label: jaNavLabel(item.href, item.label),
  }));

  const productsTabs = productCategories.map((c) => ({ key: c.id, label: jaCategoryLabel(c.id, c.label) }));
  function tabsFor(href: string): { key: string; label: string }[] | null {
    if (href === '/products' && productsTabs.length > 0) return productsTabs;
    return STATIC_PAGE_TABS_JA[href] ?? null;
  }

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <header>
      <nav className={styles.nav} style={NAV_INLINE_STYLE} data-zoel-nav="v2">
        <div className={styles.navInner}>
          <Link href="/ja" className={styles.navBrand}>
            <img
              src={brandLogo || '/images/logo-brand.png'}
              alt="ZOEL LIFE（株式会社 ZOEL LIFE）"
              style={{ height: 40, width: 'auto', display: 'block', objectFit: 'contain' }}
            />
            <span className={styles.navBrandText}>
              <span className={styles.navBrandKr}>株式会社 ZOEL LIFE</span>
              <span className={styles.navBrandEn}>ZOEL LIFE</span>
            </span>
          </Link>

          <ul className={styles.navLinks}>
            {items.map((item) => {
              const active =
                pathname === item.jaPath || (item.jaPath !== '/ja' && !!pathname?.startsWith(item.jaPath));
              return (
                <li key={item.key}>
                  <Link href={item.jaPath} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className={styles.navActions}>
            <Link
              href={jaHref('/guide')}
              className={`${styles.navCta} ${styles.guideCtaTop}`}
              aria-label="製品詳細"
              style={{ background: 'transparent', borderColor: 'rgba(212,168,67,0.5)', color: '#d4a843' }}
            >
              <span className={styles.navCtaIcon} aria-hidden>📖</span>
              <span className={styles.navCtaLabel}>製品詳細</span>
            </Link>

            <a
              href={SMARTSTORE_PRODUCT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.navCta} ${styles.storeCta}`}
              aria-label="NAVERスマートストアで購入する"
            >
              <span className={styles.navCtaLabel}>
                <span className={styles.storeCtaPrefix}>NAVER</span>スマートストア
              </span>
            </a>

            <button
              type="button"
              className={`${styles.hamburger} ${mobileOpen ? styles.open : ''}`}
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="メニューを開く"
              aria-expanded={mobileOpen}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </nav>

      <Link href={jaHref('/guide')} className={styles.guideFab} aria-label="製品詳細">
        <span className={styles.guideFabIcon} aria-hidden>📖</span>
        <span>製品詳細</span>
      </Link>

      {mobileOpen && (
        <div className={styles.mobileOverlay}>
          {items.map((item) => {
            const active = pathname === item.jaPath;
            const subTabs = tabsFor(item.href);
            return (
              <div key={item.key} className={styles.mobileNavGroup}>
                <Link href={item.jaPath} className={active ? 'active' : ''} onClick={() => setMobileOpen(false)}>
                  {item.label}
                </Link>
                {subTabs && (
                  <ul className={styles.mobileSubTabs}>
                    {subTabs.map((t) => (
                      <li key={t.key}>
                        <Link
                          href={`${item.jaPath}#tab-${encodeURIComponent(t.key)}`}
                          onClick={() => setMobileOpen(false)}
                        >
                          {t.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}
