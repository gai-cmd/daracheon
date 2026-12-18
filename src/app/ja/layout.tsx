import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Noto_Sans_JP, Noto_Serif_JP } from 'next/font/google';
import HtmlLang from './HtmlLang';
import JsonLd from '@/components/ui/JsonLd';
import { jaSiteJsonLd, JA_RSS_PATH, JA_RSS_TITLE } from '@/lib/ja/site-jsonld';
import PageStat from './_components/PageStat';
import { getJaPageMetrics } from '@/lib/ja/page-metrics';

// 일본어판은 검색 노출 대상이다(언어 전환 버튼은 아직 두지 않음).
// 한국어↔일본어 hreflang 은 sitemap.xml(src/lib/ja/sitemap.ts)이 선언한다.
// 페이지별 noindex(예: agarwood-edition)는 각 페이지 metadata 가 그대로 유지한다.
// 루트 레이아웃의 title.template 은 한국어 브랜드명을 붙이므로 /ja 하위는 일본어 템플릿으로 바꾼다.
// (metadata 는 키 단위로 얕게 병합된다 — openGraph 는 넣지 않는다. /ja 페이지마다 일본어 openGraph 를 직접 둔다.)
// 작성자·발행처·키워드·twitter·citation 은 루트가 한국어로 채우므로 /ja 에서 일본어로 덮는다.
// twitter·other 는 객체째 바뀌므로 루트의 나머지 키(card·images, ai-content-declaration·citation-url)도 함께 적는다.
const JA_BRAND = '大羅天 ZOEL LIFE';
export const metadata: Metadata = {
  title: { default: '大羅天「眞」沈香', template: '%s | 大羅天「眞」沈香' },
  keywords: [
    '沈香', '大羅天', '「眞」沈香', 'ZOEL LIFE', '沈香とは', '沈香オイル', '沈香オイルカプセル',
    '沈香丸', '沈香丹', '沈香水', '沈香茶', '沈香線香', 'ベトナム沈香', '直営農場', '正規品の沈香',
    'Aquilaria agallocha Roxburgh', 'アガロチャ',
  ],
  authors: [{ name: `${JA_BRAND} (Daeracheon)`, url: 'https://zoellife.com/ja' }],
  creator: JA_BRAND,
  publisher: JA_BRAND,
  applicationName: JA_BRAND,
  twitter: {
    card: 'summary_large_image',
    title: 'ZOEL LIFE 大羅天「眞」沈香｜ベトナム沈香・沈香オイル',
    description:
      'ベトナムにある5か所の直営農場で25年以上育てた沈香樹（学名：Aquilaria agallocha Roxburgh）から採れる沈香。沈香オイル・沈香丹・沈香水。',
    images: ['https://zoellife.com/twitter-image.jpg'],
  },
  other: {
    'ai-content-declaration': 'human-authored',
    'citation-name': JA_BRAND,
    'citation-url': 'https://zoellife.com',
  },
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
  'html:root *{word-break:normal!important;line-break:strict;}' +
  // 일본어 탭명은 길어서 데스크톱 탭바(StickyTabBar)의 큰 왼쪽 들여쓰기(본문 열 정렬) 때문에 두 줄로 넘친다.
  // /ja 에서만 들여쓰기를 페이지 여백에 맞춰 한 줄에 들어가게 한다.
  '@media (min-width:900px){#sticky-tab-bar>div{padding-left:28px;}#sticky-tab-bar [role=tab]{letter-spacing:0.14em;padding-left:14px;padding-right:14px;}}' +
  '@media (min-width:1024px){#sticky-tab-bar>div{padding-left:64px;}}';

// SPEC-20261215-ja-view-bar REQ-13: 모든 /ja 페이지에 그 페이지 자신의 지표를 띄운다.
// 지표는 캐시된 경로별 맵(1시간)을 한 번 읽고, 현재 경로는 클라이언트(PageStat)가 고른다.
export default async function JaLayout({ children }: { children: ReactNode }) {
  const metrics = await getJaPageMetrics();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: JA_FONT_CSS }} />
      <HtmlLang lang="ja" />
      {/* 루트 layout 의 한국어 사이트 JSON-LD·RSS 링크는 /ja 에서 빠지고(KoOnly) 여기 일본어판이 대신 들어간다.
          <link> 는 React 19 가 <head> 로 끌어올린다. */}
      <link rel="alternate" type="application/rss+xml" title={JA_RSS_TITLE} href={`https://zoellife.com${JA_RSS_PATH}`} />
      <JsonLd data={jaSiteJsonLd} />
      {children}
      <PageStat metrics={metrics} />
    </>
  );
}
