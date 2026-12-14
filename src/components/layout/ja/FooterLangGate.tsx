'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { isJaPath } from '@/lib/ja/href';

/**
 * 푸터 언어 분기 — /ja 경로에서는 일본어 푸터(ja), 그 외에는 원래 한국어 푸터(children)를 그대로 낸다.
 * DOM 을 덧붙이지 않으므로 한국어 페이지의 출력 HTML 은 바뀌지 않는다.
 */
export default function FooterLangGate({ ja, children }: { ja: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  return <>{isJaPath(pathname) ? ja : children}</>;
}
