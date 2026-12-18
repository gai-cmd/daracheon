'use client';

import { usePathname } from 'next/navigation';
import { isJaPath } from '@/lib/ja/href';

// 루트 레이아웃의 한국어 전용 <head> 요소(사이트 JSON-LD·RSS 링크)를 /ja 아래에서는 빼기 위한 래퍼.
// 서버에서 경로를 읽으면(headers()) 모든 페이지가 요청마다 렌더링되므로, 클라이언트 컴포넌트의
// usePathname 으로 고른다 — 정적 프리렌더 때도 경로가 정해져 있어 첫 HTML 부터 올바르게 나온다.
// 일본어판 대체 요소는 src/app/ja/layout.tsx 가 넣는다.
export default function KoOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '';
  return isJaPath(pathname) ? null : <>{children}</>;
}
