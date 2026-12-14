import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Noto_Sans_JP, Noto_Serif_JP } from 'next/font/google';
import HtmlLang from './HtmlLang';

// 일본어판은 URL 직접 확인 단계 — 검색 노출·언어 전환 버튼 없이 공개 전 검수용으로 둔다.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// 루트 레이아웃은 Noto Sans/Serif KR 이라 한자가 한국식 자형으로 나온다.
// /ja 아래에서는 일본어 자형(Noto Sans/Serif JP)을 쓴다. next/font 가 빌드 때 받아 셀프호스트한다(런타임 외부 CDN 없음).
// weight 목록은 루트(KR)와 같게 맞춘다.
const notoSansJp = Noto_Sans_JP({
  weight: ['200', '300', '400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
});
const notoSerifJp = Noto_Serif_JP({
  weight: ['300', '400', '500', '600'],
  subsets: ['latin'],
  display: 'swap',
});

// 사이트 CSS 는 전부 var(--font-sans) / var(--font-serif) 로 글꼴을 고른다(src/styles/zoel/tokens.css).
// 루트 <html> 의 next/font 클래스(.__variable_xxx, 명시도 0,1,0)가 이 변수를 KR 글꼴로 정의하므로,
// 명시도가 더 높은 html:root(0,1,1)로 /ja 에서만 JP 글꼴로 바꾼다.
// 이 <style> 은 /ja 레이아웃 안에 있으므로 서버 렌더 첫 화면부터 적용되고, /ja 를 벗어나면 함께 사라진다.
// 줄바꿈: 사이트 곳곳의 word-break: keep-all(한국어 어절 단위)은 띄어쓰기 없는 일본어를 한 줄로 밀어낸다.
// /ja 에서만 normal 로 되돌리고 일본어 금칙 처리(line-break: strict)를 켠다. 이 규칙도 /ja 레이아웃과 함께 사라진다.
const JA_FONT_CSS =
  `html:root{--font-sans:${notoSansJp.style.fontFamily};--font-serif:${notoSerifJp.style.fontFamily};}` +
  'html:root *{word-break:normal!important;line-break:strict;}';

export default function JaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: JA_FONT_CSS }} />
      <HtmlLang lang="ja" />
      {children}
    </>
  );
}
