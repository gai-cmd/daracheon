import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import HtmlLang from './HtmlLang';

// 일본어판은 URL 직접 확인 단계 — 검색 노출·언어 전환 버튼 없이 공개 전 검수용으로 둔다.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function JaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HtmlLang lang="ja" />
      {children}
    </>
  );
}
