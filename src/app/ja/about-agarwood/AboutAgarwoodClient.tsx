'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from '@/styles/zoel/story-page.module.css';
import topic from '@/components/seo/TopicHub.module.css';
import StickyTabBar from '@/components/layout/StickyTabBar';
import { useHashTab, setTabHash } from '@/lib/use-hash-tab';
import type { AboutAgarwoodData, OfficialSourcesSection, AuthenticityTab, MediaTabData, Paper, Scripture } from '@/app/about-agarwood/page';
import { jaHref } from '@/lib/ja/href';
import ViewBar, { type ViewBarProps } from '../_components/ViewBar';

// 경전 탭 — 히어로 이미지 아래, 카드 그리드 위에 들어가는 도입 문단 기본값.
// admin (scriptureIntro) 에서 덮어쓸 수 있고, 빈 줄(\n\n)로 문단 구분.
const DEFAULT_SCRIPTURE_INTRO = `沈香は、単なる香料ではありません。仏典や聖書、イスラムの文献、そして東洋の主要な古典・経典に神聖な香りとして記されてきた貴重な香木であり、古くから供養や瞑想、儀礼といった聖なる場で用いられてきました。数千年の歴史のなかで、沈香は王室や寺院、宗教儀式に用いられるほど特別な価値を認められてきたのです。

とりわけ、経典にその名が残るほど尊ばれてきたという事実は、沈香の品格と象徴性を物語っています。香りのよい素材という枠を超え、神聖さと尊さを宿す香りとして受け継がれてきました。長い歳月にわたり東西の文化と信仰のなかで大切にされてきた沈香は、今日でも高級な原料として高く評価されています。`;

// 스크롤 기반 reveal 애니메이션 제거 — 71곳의 IntersectionObserver가 랙을 유발하던 문제 해결.
// 외부 호환을 위해 동일 시그니처를 유지하지만 단순 wrapper 로 동작.
function RevealOnScroll({ children }: { children: ReactNode; direction?: string; delay?: number; className?: string }) {
  return <>{children}</>;
}

/**
 * 학명(Latin scientific name) 및 괄호 음역을 한 덩어리로 유지.
 * word-break: keep-all 만으로는 영문 단어 사이 공백에서의 줄바꿈을
 * 막을 수 없으므로 white-space: nowrap 인라인 span 으로 처리.
 * 패턴: 대문자 시작 두 단어 이상 + 선택적으로 뒤따르는 (한국어 음역)
 */
function renderWithNowrap(text: string): ReactNode {
  const re = /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+(?:\s*\([^)]+\))?)/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(
      <span key={match.index} style={{ whiteSpace: 'nowrap' }}>
        {match[0]}
      </span>
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length > 1 ? nodes : text;
}

/**
 * 본문 안의 "침향" 단어를 골드(var(--accent))로 강조.
 * 한자 沈香 도 함께 처리. 복합어("침향목", "침향나무" 등)에서도 "침향" 부분만 강조.
 */
function highlightAgarwood(text: string): ReactNode {
  const re = /(沈香)/g;
  const parts = text.split(re);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    part === '沈香' ? (
      <span key={i} style={{ color: 'var(--accent)', fontWeight: 500 }}>{part}</span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

/**
 * `*...*` 마커는 별표만 떼어내고 본문 폰트 그대로 렌더 (골드 강조 없음).
 * 학명(라틴 두 단어+한국어 음역 괄호) 부분은 renderWithNowrap 로 nowrap 유지.
 */
function renderMarkedNowrap(text: string, keyPrefix = 'mn'): ReactNode {
  const out: ReactNode[] = [];
  let remaining = text;
  let idx = 0;
  while (remaining.length > 0) {
    const start = remaining.indexOf('*');
    if (start === -1) {
      out.push(<span key={`${keyPrefix}-${idx++}`}>{renderWithNowrap(remaining)}</span>);
      break;
    }
    const end = remaining.indexOf('*', start + 1);
    if (end === -1) {
      out.push(<span key={`${keyPrefix}-${idx++}`}>{renderWithNowrap(remaining)}</span>);
      break;
    }
    if (start > 0) out.push(<span key={`${keyPrefix}-${idx++}`}>{renderWithNowrap(remaining.slice(0, start))}</span>);
    out.push(
      <span key={`${keyPrefix}-${idx++}`}>{renderWithNowrap(remaining.slice(start + 1, end))}</span>,
    );
    remaining = remaining.slice(end + 1);
  }
  return out;
}

/**
 * *...* 마커 → 골드 <em>, \n → <br /> 로 렌더링.
 * 홈에서 옮긴 Solution CTA 의 title 강조용.
 */
function renderMarkedGold(text: string): ReactNode {
  const lines = text.split('\n');
  return lines.map((line, li) => {
    const parts: ReactNode[] = [];
    let remaining = line;
    let idx = 0;
    while (remaining.length > 0) {
      const start = remaining.indexOf('*');
      if (start === -1) {
        parts.push(remaining);
        break;
      }
      const end = remaining.indexOf('*', start + 1);
      if (end === -1) {
        parts.push(remaining);
        break;
      }
      if (start > 0) parts.push(remaining.slice(0, start));
      parts.push(
        <em
          key={`em-${li}-${idx++}`}
          style={{
            color: 'var(--accent)',
            fontStyle: 'normal',
            fontFamily: "var(--font-serif), serif",
            fontWeight: 400,
          }}
        >
          {remaining.slice(start + 1, end)}
        </em>
      );
      remaining = remaining.slice(end + 1);
    }
    return (
      <span key={`l-${li}`}>
        {parts}
        {li < lines.length - 1 && <br />}
      </span>
    );
  });
}


const DEFAULT_AUTHENTICITY: AuthenticityTab = {
  subtitle: '偽物が出回る市場だからこそ、この3点を必ずご確認ください。',
  intro: '韓国でも数多くの沈香製品が紹介されてきましたが、大切なのは「本物とは何か」という定義です。しかし、本物を見分ける基準は、必ずしも広く知られているわけではありません。本物の沈香は、大きく3つの方法 — 学名・産地・証明書類 — で確かめることができます。',
  check01Title: '学名を確かめる',
  check01Body: '韓国の公定書や公的研究機関の資料など、以下の4つの資料に共通して記載されている沈香の学名は、Aquilaria agallocha Roxburgh（アクイラリア・アガロチャ・ロクスバーグ）です。',
  check01Sources: [
    { label: '大韓民国薬典外韓薬（生薬）規格集', value: '沈香の学名を Aquilaria agallocha Roxburgh と明確に定義。' },
    { label: '韓国食品医薬品安全処（MFDS）食品公典', value: '韓国で食品原料として認められている沈香の学名2種 — Aquilaria agallocha Roxburgh / Aquilaria malaccensis Lam.' },
    { label: 'MFDS 韓薬材官能検査解説書', value: '沈香樹を Aquilaria agallocha Roxburgh と定義。' },
    { label: '韓国韓医学研究院 韓薬資源研究センター', value: '沈香樹を常緑高木のAquilaria agallocha Roxburghとして解説。' },
  ],
  check01Summary: {
    line1: 'VIHECO中央製薬の成分明細書には、**Aquilaria agallocha Roxburgh** の学名が明記されています。',
    line2: '同社の成分明細書には、医薬品原料としての登録に関する情報が記載されています。',
  },
  check02Title: '産地を確かめる',
  check02Body: '古い文献では、現在のベトナムにあたる地域が沈香の優れた産地として紹介されています。ベトナム産は歴史的に最も高い品質を認められ、現在も高値で取引されています。',
  check02QuoteSource: '『香乗』・明代（1611年）',
  check02QuoteBody: '明代の周嘉胄が香について記した書物です。沈香の品質を産地ごとに詳しく記し、真臘（眞臘）産を最上品、占城産を上品と位置づけています。真臘は現在のカンボジアとベトナム南部、占城はベトナム中部にあたります。このほかにも交趾、安南などベトナムの産地を最上品として記録しています。',
  check02EraIntro: "歴史的な記録では、*「ベトナム産」*が最高とされてきました。数千年にわたる文献が、その価値を証明しています。",
  check02Eras: [
    { era: '唐代', body: '沈香の主な産地を交趾・林邑と記録しており、これらの地域は現在のベトナムにあたります。' },
    { era: '宋代', body: '交趾・安南・占城など、現在のベトナムにあたる地域が主な産地として記録されています。' },
    { era: '元代', body: '安南地域が記録されており、現在のベトナムにあたります。' },
    { era: '明代', body: '『大明会典』でも、安南と占城が中心的な産地として登場します。' },
    { era: '『香乗』', body: '真臘を最上、占城をその次と評しています。いずれも現在のベトナムとその周辺地域です。' },
    { era: '朝鮮時代', body: '朝鮮の記録からは、清代にベトナムが沈香の生産と交易を主導し、ベトナム産が「正品」と認められていたことまで確認できます。' },
  ],
  check02EraOutro: 'このように、時代をさかのぼっても、さまざまな国の記録をひもといても、共通して登場する中心地は*現在のベトナム地域*です。だからこそ、今日もベトナム産の沈香が高い価値を認められているのです。',
  check03Title: '書類を確かめる',
  check03Body: '本物の沈香であれば、以下の証明書類がそろっているはずです。特にCITES関連の書類では、ワシントン条約に基づく取引の許可内容を確認できます。',
  check03Docs: [
    { doc: '原産地証明書', desc: '原産国がベトナムであることを確認', highlight: false },
    { doc: '正式輸入の証明書類', desc: '適正な通関・検疫・輸入を確認', highlight: false },
    { doc: '有機認証書', desc: '有機栽培の基準への適合状況や、農薬・化学物質の使用管理を確認', highlight: false },
    { doc: 'CITESに基づく許可書・証明書', desc: 'ワシントン条約に基づく取引の許可内容を確認する書類', highlight: true },
    { doc: '成分検査書', desc: '実際の沈香成分の含有量を確認', highlight: false },
    { doc: '有害物質試験成績書', desc: '重金属・残留農薬・微生物などを確認', highlight: false },
  ],
};

// 경전에 실린 침향 — 소스: "불교,성경속 침향.docx" (대라천 자료, 2026-04-17)
// 인용문은 문서 원문을 그대로 보존. admin 에서 scriptures 를 채우면 그 값이 우선되고,
// 비어 있을 때만 이 기본값이 노출된다.
const DEFAULT_SCRIPTURES: Scripture[] = [
  {
    title: '民数記 24:5-6',
    author: '旧約聖書',
    year: '聖書・旧約',
    topic: '主が植えられた沈香の木',
    description:
      '「ヤコブよ、あなたの天幕は、イスラエルよ、あなたの住まいは、なんと麗しいことか。それは谷のように広がり、川辺の園のようで、主が植えられた沈香の木のよう、水辺の香柏のようだ。」',
  },
  {
    title: '詩篇 45:8',
    author: '旧約聖書',
    year: '聖書・旧約',
    topic: '王の衣の香り',
    description:
      '「王の衣はみな、没薬と沈香と肉桂の香りを放ち、象牙の宮殿から流れる弦の調べが王を喜ばせる。」',
  },
  {
    title: '箴言 7:16-17',
    author: '旧約聖書',
    year: '聖書・旧約',
    topic: '寝床に振りまいた沈香',
    description:
      '「わたしは寝床に敷物とエジプトの模様織りの掛け布を広げ、没薬と沈香と桂皮を振りまいた。」',
  },
  {
    title: '雅歌 4:13-14',
    author: '旧約聖書',
    year: '聖書・旧約',
    topic: '園に満ちるさまざまな香り',
    description:
      '「あなたから生じるのは、ざくろの木と麗しい果樹、ヘンナとナルド、ナルドとサフラン、菖蒲と肉桂、さまざまな乳香の木、没薬と沈香、そしてあらゆる尊い香料である。」',
  },
  {
    title: 'ヨハネによる福音書 19:39',
    author: '新約聖書',
    year: '聖書・新約',
    topic: 'イエスの埋葬に用いられた沈香',
    description:
      '「以前、夜にイエスのもとを訪ねたニコデモも、没薬と沈香を混ぜたものを百リトラほど持って来た。」イエスが亡くなった後、その亡骸を葬る場面に沈香が登場します。古代エジプトでも、ミイラの保存に沈香が用いられたと伝えられています。',
  },
  {
    title: '薬師経',
    author: '薬師如来信仰の経典',
    year: '仏教経典',
    topic: '修行と供養の浄香',
    description:
      '薬師経にまつわる諸儀軌には、修行の前後に浄香として沈香を用いると記されています。供養を捧げる際には最上の香料として沈香を用い、心の清めや病気平癒を願う儀式に用いられました。香り高い沈香は修行者の心身を澄ませるものと考えられ、儀式のなかで浄化・治癒・瞑想の集中を助ける象徴的な香料として、とりわけ薬師如来信仰において重要な役割を担っています。',
  },
  {
    title: '法華経 — 第19品 説法行者品',
    author: '妙法蓮華経',
    year: '仏教経典',
    topic: '天香としての象徴',
    description:
      '「受持護持此經者, 雖在世間, 猶能辨其天香」— この経を受持する者は、世間にありながらも天の香り（天香）を聞き分けることができる。この経を身に保ち実践する者は、この地にありながら天上の尊い香り、すなわち沈香のような神聖な香りを感じ取れるという意味です。沈香は単なる香料を超え、経典を修持・守護する者の真心を象徴し、功徳と成就をたとえる神聖な要素として用いられてきました。',
  },
  {
    title: '華厳戒経および関連注釈',
    author: '華厳修行の儀礼書',
    year: '仏教経典',
    topic: '功徳回向の象徴',
    description:
      '華厳戒経は、華厳の修行者の戒律と功徳の回向を重んじます。経典本文に具体的な香料名が出てこなくとも、注釈や儀礼書では沈香が修行の道具として説明されています。祭祀や戒香の儀式で沈香が焚かれ、その煙によって自らの功徳を回向する象徴的な行為とされました。沈香は真心と功徳の香りを象徴し、これを焚くことで修行者は自らの功徳を衆生へ回向する儀式を行うのです。',
  },
  {
    title: '沈香頌 — 伝統の偈頌',
    author: '大羅天 資料集',
    year: '伝統の偈頌',
    topic: '沈香に宿る禅の情趣',
    description:
      '受創之木 獨立孤峙 — 傷を負った木がひっそりと立ち、傷中生露 滴香成寶 — 傷から流れた樹液が香りとなり、山に香る宝となった。生中之死 死中之生, 是謂沈香 — 生のなかの死、死のなかの生、それこそを沈香という。久生香氣 入人入定 — 火のなかから立ちのぼる香煙は人を瞑想へと導き、一香萬靜 無聲之樂 — ひとつの香りが万の静けさを呼び、音なき喜びを生み、念觀觀音 隨香入定 — その香りに従って観世音菩薩を念ずれば、香のなかに静寂が宿る。唵嘛呢叭咪吽 — オン・マニ・ペメ・フムと唱えれば、自滅業障 消盡欲染 — おのずと業障が消え、欲望の炎が静まり、氣淸心靜 沈香悠然 — 気は澄み心は静まり、沈香に包まれ、俗世を忘れる。',
  },
];

// 언론에 실린 침향 — CMS(mediaTab)가 비어 있을 때 쓰는 헤더 기본값.
// 기사 목록 자체는 기본값을 두지 않는다: 실재하지 않는 보도가 노출되면 안 되므로
// 항목이 0건이면 목록 대신 안내 문구만 표시한다.
const DEFAULT_MEDIA_HEADER = {
  tag: 'In the Press · メディア掲載',
  title: 'メディアが伝えた沈香',
  subtitle: '主要メディアが報じた大羅天「眞」沈香の記録です。',
};

/**
 * 표기용 날짜('2026.05.16')를 <time dateTime> 속성용 ISO(YYYY-MM-DD)로 변환.
 * 형식을 알아볼 수 없으면 원본을 그대로 둔다 (서버의 toIsoDate 와 동일 규칙).
 */
function toIsoDateAttr(raw: string): string {
  const m = raw.trim().match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!m) return raw.trim();
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

interface Props {
  data: AboutAgarwoodData | null;
  /** Chapter I 제목 바로 아래 정의 단락 — 페이지 FAQ '침향이란 무엇인가요?' 답변과 같은 문자열. */
  definitionLead?: string;
  /** '진짜 침향 구별' 섹션 안에 보여 줄 구별법 블로그 글(발행 글만, 저장소 제목). */
  authenticityPosts?: { slug: string; title: string }[];
  /** 구별법 글 slug 별 조회수 바(서버에서 계산). 없으면 바 없이 예전 그대로 그린다. */
  authenticityViewBars?: Record<string, ViewBarProps>;
}

const TABS = ['沈香とは？', '本物の沈香の見分け方', '経典にみる沈香', '文献にみる沈香', '論文にみる沈香', 'メディアが伝えた沈香'] as const;

export default function AboutAgarwoodClient({ data, definitionLead, authenticityPosts = [], authenticityViewBars }: Props) {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [hoveredDefinitionBox, setHoveredDefinitionBox] = useState<boolean>(false);
  const [paperSummaryOpen, setPaperSummaryOpen] = useState<Paper | null>(null);

  useHashTab(
    (k) => setActiveTab(Number(k)),
    (k) => /^[0-9]+$/.test(k) && Number(k) >= 0 && Number(k) < TABS.length
  );

  // 모달 열린 동안 body 스크롤 락 + ESC 닫기
  useEffect(() => {
    if (!paperSummaryOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaperSummaryOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [paperSummaryOpen]);

  const hero = data?.hero;
  const definition = data?.definitionSection;
  const formationSteps = data?.formationSteps ?? [];
  const specialReasons = data?.specialReasons ?? [];
  const benefits = data?.benefits ?? [];
  const dosageSection = data?.dosageSection;
  const literatures = data?.literatures ?? [];
  const scriptures: Scripture[] = data?.scriptures && data.scriptures.length > 0 ? data.scriptures : DEFAULT_SCRIPTURES;
  const scriptureIntro: string = (data?.scriptureIntro && data.scriptureIntro.trim()) || DEFAULT_SCRIPTURE_INTRO;
  const papers = data?.papers ?? [];
  const mediaTab: MediaTabData = data?.mediaTab ?? { items: [] };
  const mediaItems = mediaTab.items ?? [];
  const officialSources = data?.officialSourcesSection;
  const auth = data?.authenticityTab ?? DEFAULT_AUTHENTICITY;
  const tabHeroes = data?.tabHeroes ?? {};

  return (
    <>
      {/* HERO */}
      <section className={`${styles.hero} orn-grain orn-grain--faint`} style={{ paddingBottom: '40px' }}>
        {hero?.heroImage && (
          <Image
            src={hero.heroImage}
            alt="沈香とは — アガロチャ種の沈香を紹介するメインビジュアル"
            fill
            sizes="100vw"
            priority
            style={{ objectFit: 'cover', objectPosition: 'center', opacity: 0.7 }}
          />
        )}
        <div
          className="orn-plume"
          aria-hidden
          style={{ right: '4%', bottom: '-80px', opacity: 0.42, zIndex: 1 }}
        />
        <div className={styles.wrap}>
          <div className={styles.kicker}>{hero?.sectionTag ?? '沈香の物語 · Agarwood Story'}</div>
          <div className={styles.heroMain}>
            <h1>
              {hero?.titleKr ?? 'これからは本物の沈香を。'}
              <br />
              <em>{hero?.titleEn ?? 'まずは学名をご確認ください'}</em>
            </h1>
            <p className={styles.lede}>
              {renderWithNowrap(
                hero?.subtitle ??
                  '韓国食品医薬品安全処（MFDS）告示の「大韓民国薬典外韓薬（生薬）規格集」と「食品公典」。その両方に公式に収載された沈香 — Aquilaria agallocha Roxburgh。'
              )}
            </p>
          </div>
        </div>
      </section>

      <StickyTabBar
        ariaLabel="ページタブ"
        tabs={TABS.map((label, i) => ({ key: String(i), label }))}
        activeKey={String(activeTab)}
        onChange={(k) => {
          setActiveTab(Number(k));
          setTabHash(k);
        }}
      />

      {/* ════════════ TAB 0: 침향이란? ════════════ */}
      <div role="tabpanel" id={`tabpanel-0`} hidden={activeTab !== 0}>
<>
          {/* Chapter 01 — Definition */}
          <section className={styles.chapter}>
            <div className={styles.wrap}>
              <div className={styles.chapterGrid}>
                <div>
                  <div className={styles.chapterNum}>01</div>
                  <div className={styles.chapterTag}>Chapter I · Definition</div>
                </div>
                <div className={styles.chapterBody}>
                  <RevealOnScroll>
                    <h2>{definition?.title ?? '沈香とは何か？'}</h2>
                  </RevealOnScroll>
                  {/* 정의 단락 — 제목의 질문에 먼저 답한다. 어드민 저장 문구(아래 소제목·본문)는 그대로 둔다. */}
                  {definitionLead && (
                    <RevealOnScroll delay={50}>
                      <p>{definitionLead}</p>
                    </RevealOnScroll>
                  )}
                  <RevealOnScroll delay={100}>
                    <p className={styles.chapterSubtitle}>
                      {definition?.subtitle ?? '良質な沈香を収穫するまでには、少なくとも26年の歳月が必要です。'}
                    </p>
                  </RevealOnScroll>
                  {tabHeroes.tab0 && (
                    <RevealOnScroll delay={150}>
                      <div
                        style={{
                          marginTop: 30,
                          position: 'relative',
                          width: '100%',
                          aspectRatio: '16/9',
                          border: '1px solid rgba(212,168,67,0.2)',
                          overflow: 'hidden',
                        }}
                      >
                        <Image
                          src={tabHeroes.tab0}
                          alt="沈香とは？ — イメージ写真"
                          fill
                          sizes="(max-width: 768px) 100vw, 880px"
                          style={{ objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    </RevealOnScroll>
                  )}
                  <RevealOnScroll delay={200}>
                    <p>
                      {definition?.body ??
                        '大羅天「眞」沈香は、有機栽培に関する独自の特許技術を用いて生産され、そのすべての工程をモニタリングし、透明性をもってお客様にお届けしています。大羅天「眞」沈香は、長年培ってきた独自の技術とこだわりから生まれた逸品です。'}
                    </p>
                  </RevealOnScroll>
                  {definition?.images && definition.images.filter(Boolean).length > 0 && (
                    <RevealOnScroll delay={250}>
                      <div
                        style={{
                          marginTop: 26,
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                          gap: 14,
                        }}
                      >
                        {definition.images.filter(Boolean).map((src, i) => (
                          <div
                            key={src + i}
                            style={{
                              position: 'relative',
                              width: '100%',
                              aspectRatio: '4/3',
                              border: '1px solid rgba(212,168,67,0.2)',
                              overflow: 'hidden',
                            }}
                          >
                            <Image
                              src={src}
                              alt={`${definition?.title ?? '沈香'} 写真 ${i + 1}`}
                              fill
                              sizes="(max-width: 768px) 50vw, 25vw"
                              style={{ objectFit: 'cover', display: 'block' }}
                            />
                          </div>
                        ))}
                      </div>
                    </RevealOnScroll>
                  )}
                  <RevealOnScroll delay={300}>
                    <div
                      onMouseEnter={() => setHoveredDefinitionBox(true)}
                      onMouseLeave={() => setHoveredDefinitionBox(false)}
                      style={{
                        marginTop: 26,
                        padding: '20px 20px',
                        border: `2px solid ${hoveredDefinitionBox ? 'var(--accent)' : 'rgba(212,168,67,0.5)'}`,
                        background: hoveredDefinitionBox ? 'rgba(212,168,67,0.15)' : 'rgba(212,168,67,0.08)',
                        transition: 'border-color 300ms ease, background 300ms ease',
                        cursor: 'pointer',
                        boxShadow: hoveredDefinitionBox ? '0 8px 32px rgba(212,168,67,0.15)' : '0 4px 16px rgba(212,168,67,0.05)',
                        overflow: 'hidden',
                      }}
                    >
                      <p style={{ fontFamily: "var(--font-serif), serif", fontSize: 'clamp(0.95rem, 3vw, 1.08rem)', color: '#fff', marginBottom: 8, fontWeight: 600, wordBreak: 'normal' }}>
                        本物の沈香を選ぶ際は、必ず学名と品種をご確認ください。
                      </p>
                      <p style={{ fontSize: 'clamp(0.82rem, 2.5vw, 0.92rem)', color: 'rgba(255,255,255,0.7)', lineHeight: 1.85, wordBreak: 'normal', overflowWrap: 'break-word' }}>
                        韓国の生薬規格集に記載されている沈香の学名は{' '}
                        <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                          アクイラリア・アガロチャ・ロクスバーグ{' '}
                          ({definition?.officialNameCallout ?? 'Aquilaria agallocha Roxburgh'})
                        </span>
                        です。
                      </p>
                    </div>
                  </RevealOnScroll>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter 02 — Formation */}
          <section className={styles.chapter}>
            <div className={styles.wrap}>
              <div className={styles.chapterGrid}>
                <div>
                  <div className={styles.chapterNum}>02</div>
                  <div className={styles.chapterTag}>Chapter II · Formation</div>
                </div>
                <div className={styles.chapterBody}>
                  <RevealOnScroll>
                    <h2>{data?.formationSectionTitle ?? '沈香はどのようにして生まれるのか？'}</h2>
                  </RevealOnScroll>
                  <RevealOnScroll delay={100}>
                    <p className={styles.chapterSubtitle}>
                      自然の治癒本能が生んだ奇跡の香り
                    </p>
                  </RevealOnScroll>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: 24,
                    }}
                  >
                    {(formationSteps.length > 0
                      ? formationSteps
                      : [
                          { step: '01', title: '外部からの刺激', description: '沈香樹が外傷やカビの感染などの刺激を受けます。' },
                          { step: '02', title: '樹脂の分泌', description: '木は傷口を守るために樹脂を分泌します。' },
                          { step: '03', title: '沈着', description: '分泌された樹脂が数十年をかけて木の内部にゆっくりと沈着します。' },
                          { step: '04', title: '形成', description: '樹脂が十分に沈着した部分が香木 — 沈香となります。' },
                        ]
                    ).map((item, i) => (
                      <RevealOnScroll key={item.step + i} delay={i * 90}>
                        <div style={{ textAlign: 'center', border: '1px solid rgba(212,168,67,0.15)', overflow: 'hidden' }}>
                          {item.image && (
                            <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3' }}>
                              <Image src={item.image} alt={item.title} fill sizes="(max-width: 768px) 100vw, 25vw" style={{ objectFit: 'cover', display: 'block' }} />
                            </div>
                          )}
                          <div style={{ padding: '20px 16px' }}>
                            <div
                              style={{
                                width: 72,
                                height: 72,
                                margin: '0 auto 18px',
                                borderRadius: '50%',
                                border: '1px solid var(--accent)',
                                display: 'grid',
                                placeItems: 'center',
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '1.2rem',
                                fontWeight: 400,
                                color: 'var(--accent)',
                              }}
                            >
                              {item.step}
                            </div>
                            <h4 style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.08rem', color: 'var(--accent-soft)', marginBottom: 10, fontWeight: 400 }}>
                              {item.title}
                            </h4>
                            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.75, fontWeight: 300 }}>
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </RevealOnScroll>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter 03 — Why Special (4가지 이유) */}
          <section className={styles.chapter} data-alt="1">
            <div className={styles.wrap}>
              <div className={styles.chapterGrid}>
                <div>
                  <div className={styles.chapterNum}>03</div>
                  <div className={styles.chapterTag}>Chapter III · Why Special</div>
                </div>
                <div className={styles.chapterBody}>
                  <RevealOnScroll>
                    <h2>{data?.specialReasonsSectionTitle ?? '沈香が特別である4つの理由'}</h2>
                  </RevealOnScroll>
                  <div
                    style={{
                      marginTop: 26,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: 20,
                    }}
                  >
                    {(specialReasons.length > 0
                      ? specialReasons
                      : [
                          { title: '数十年の歳月', description: '20年以上の長い歳月がつくり出した自然の結晶です。' },
                          { title: '希少な樹脂', description: '世界的に生産量が限られた貴重な香木です。' },
                          { title: '学名による原料の確認', description: 'MFDS告示の学名 Aquilaria agallocha Roxburgh。' },
                          { title: '東西の医学書', description: '『東医宝鑑』『本草綱目』など、数千年にわたり生薬として記録されてきました。' },
                        ]
                    ).map((card, i) => (
                      <RevealOnScroll key={card.title + i} delay={i * 90}>
                        <div
                          style={{
                            border: '1px solid rgba(212,168,67,0.22)',
                            background: 'rgba(255,255,255,0.02)',
                            height: '100%',
                            overflow: 'hidden',
                          }}
                        >
                          {card.image && (
                            <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9' }}>
                              <Image src={card.image} alt={card.title} fill sizes="(max-width: 768px) 100vw, 25vw" style={{ objectFit: 'cover', display: 'block' }} />
                            </div>
                          )}
                          <div style={{ padding: 26 }}>
                            <div
                              style={{
                                fontFamily: "var(--font-mono), ui-monospace, monospace",
                                fontSize: '0.62rem',
                                letterSpacing: '0.26em',
                                color: 'var(--accent)',
                                textTransform: 'uppercase',
                                marginBottom: 14,
                              }}
                            >
                              {String(i + 1).padStart(2, '0')} — Reason
                            </div>
                            <h4 style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.12rem', color: '#fff', marginBottom: 10, fontWeight: 400, lineHeight: 1.4 }}>
                              {card.title}
                            </h4>
                            <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.85, fontWeight: 300 }}>
                              {card.description}
                            </p>
                          </div>
                        </div>
                      </RevealOnScroll>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter 04 — Benefits */}
          <section className={styles.chapter}>
            <div className={styles.wrap}>
              <div className={styles.chapterGrid}>
                <div>
                  <div className={styles.chapterNum}>04</div>
                  <div className={styles.chapterTag}>Chapter IV · Benefits</div>
                </div>
                <div className={styles.chapterBody}>
                  <RevealOnScroll>
                    <h2>{data?.benefitsSectionTitle ?? '伝統医学と現代の研究にみる沈香'}</h2>
                  </RevealOnScroll>
                  <div
                    style={{
                      marginTop: 26,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: 20,
                    }}
                  >
                    {(benefits.length > 0
                      ? benefits
                      : [
                          { title: '気血の巡り', description: '伝統医学の文献では、沈香は気の巡りに関わる生薬として紹介されています。' },
                          { title: '伝統医学における位置づけ', description: '伝統医学の文献には、沈香は体を温める性質を持つと記されています。' },
                          { title: '心の安定', description: '沈香の香りとリラックスや睡眠との関係について、研究が行われています。' },
                          { title: '炎症・血管に関する研究', description: '炎症の抑制と血管の健康に関する研究が報告されています。' },
                          { title: '脳の健康', description: '脳血流や神経細胞への影響について、基礎研究が行われています。ヒトでの有効性を示す臨床的な根拠はまだ限られています。' },
                          { title: '消化 · 腹部の不調', description: '伝統医学の文献には、沈香と消化の関係についての記述があります。' },
                        ]
                    ).map((b, i) => (
                      <RevealOnScroll key={b.title + i} delay={(i % 6) * 70}>
                        <div style={{ borderTop: '1px solid rgba(212,168,67,0.2)', overflow: 'hidden' }}>
                          {b.image && (
                            <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', marginBottom: 0 }}>
                              <Image src={b.image} alt={b.title} fill sizes="(max-width: 768px) 100vw, 33vw" style={{ objectFit: 'cover', display: 'block' }} />
                            </div>
                          )}
                          <div style={{ paddingTop: 18 }}>
                            <div
                              style={{
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '1.3rem',
                                color: 'var(--accent)',
                                fontWeight: 400,
                                marginBottom: 8,
                              }}
                            >
                              {String(i + 1).padStart(2, '0')}
                            </div>
                            <h4 style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.02rem', color: '#fff', marginBottom: 8, fontWeight: 400 }}>
                              {b.title}
                            </h4>
                            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.62)', lineHeight: 1.8, fontWeight: 300 }}>
                              {b.description}
                            </p>
                          </div>
                        </div>
                      </RevealOnScroll>
                    ))}
                  </div>
                  {/* 효능 허브로 가는 링크 한 줄 — 어드민 저장 효능 문구 밖. 라벨은 홈 '더 알아보기' 줄과 같다. */}
                  <p className={topic.inlineLinks}>
                    <Link href={jaHref('/agarwood-benefits')}>
                      沈香の効能 — 研究と伝統文献 <span aria-hidden="true">→</span>
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter V — Dosage · 하루 적정 복용량 */}
          {dosageSection && dosageSection.items && dosageSection.items.length > 0 && (
            <section className={styles.chapter}>
              <div className={styles.wrap}>
                <div className={styles.chapterGrid}>
                  <div>
                    <div className={styles.chapterNum}>05</div>
                    <div className={styles.chapterTag}>{dosageSection.tag ?? 'Chapter V · Dosage'}</div>
                  </div>
                  <div className={styles.chapterBody}>
                    <RevealOnScroll>
                      <h2>{dosageSection.title}</h2>
                    </RevealOnScroll>
                    <div style={{ marginTop: 26, display: 'grid', gap: 20 }}>
                      {dosageSection.items.map((item, i) => (
                        <RevealOnScroll key={item.num + i} delay={i * 80}>
                          <div
                            style={{
                              border: '1px solid rgba(212,168,67,0.25)',
                              background: 'rgba(212,168,67,0.04)',
                              borderRadius: 4,
                              overflow: 'hidden',
                            }}
                          >
                            {item.image && (
                              <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9' }}>
                                <Image
                                  src={item.image}
                                  alt={item.title}
                                  fill
                                  sizes="(max-width: 768px) 100vw, 800px"
                                  style={{ objectFit: 'cover', display: 'block' }}
                                />
                              </div>
                            )}
                            <div style={{ padding: '20px 24px' }}>
                            <div
                              style={{
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '1.1rem',
                                color: 'var(--accent)',
                                fontWeight: 400,
                                marginBottom: 10,
                              }}
                            >
                              {item.num}
                            </div>
                            <h4
                              style={{
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '1.08rem',
                                color: '#fff',
                                marginBottom: 10,
                                fontWeight: 500,
                                lineHeight: 1.5,
                              }}
                            >
                              {item.title}
                            </h4>
                            <p
                              style={{
                                fontSize: '0.94rem',
                                color: 'rgba(255,255,255,0.72)',
                                lineHeight: 1.85,
                                fontWeight: 300,
                                whiteSpace: 'pre-line',
                              }}
                            >
                              {item.body}
                            </p>
                            </div>
                          </div>
                        </RevealOnScroll>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
          {/* Chapter 06 — 공식 근거 문헌 (한국 공식 4대 기준) */}
          {officialSources && (
            <section className={styles.chapter} data-alt="1">
              <div className={styles.wrap}>
                <div className={styles.chapterGrid}>
                  <div>
                    <div className={styles.chapterNum}>06</div>
                    <div className={styles.chapterTag}>Chapter VI · Official Proof</div>
                  </div>
                  <div className={styles.chapterBody}>
                    <RevealOnScroll>
                      <h2>{officialSources.title}</h2>
                    </RevealOnScroll>
                    <RevealOnScroll delay={100}>
                      <p className={styles.chapterSubtitle}>
                        {officialSources.subtitle}
                      </p>
                    </RevealOnScroll>
                    <div style={{ display: 'grid', gap: 20 }}>
                      {officialSources.sources.map((src, i) => (
                        <RevealOnScroll key={src.num} delay={i * 80}>
                          <div
                            style={{
                              padding: '24px 28px',
                              border: `1px solid ${src.highlight ? 'rgba(255,100,80,0.35)' : 'rgba(212,168,67,0.25)'}`,
                              background: src.highlight ? 'rgba(255,100,80,0.04)' : 'rgba(212,168,67,0.04)',
                              borderRadius: 4,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 14 }}>
                              <span
                                style={{
                                  flexShrink: 0,
                                  width: 36,
                                  height: 36,
                                  borderRadius: '50%',
                                  border: '1px solid var(--accent)',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontFamily: "var(--font-serif), serif",
                                  fontSize: '0.85rem',
                                  color: 'var(--accent)',
                                }}
                              >
                                {src.num}
                              </span>
                              <div>
                                <h4 style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.08rem', color: '#fff', marginBottom: 4, fontWeight: 500 }}>
                                  {src.name}
                                </h4>
                                <p style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.65rem', letterSpacing: '0.18em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                                  {src.authority}
                                </p>
                              </div>
                            </div>
                            <div
                              style={{
                                marginBottom: 12,
                                padding: '10px 14px',
                                background: 'rgba(212,168,67,0.1)',
                                borderLeft: '3px solid var(--accent)',
                              }}
                            >
                              <p style={{ fontSize: '0.94rem', color: '#fff', fontWeight: 600, margin: 0 }}>{src.finding}</p>
                            </div>
                            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.68)', lineHeight: 1.85, fontWeight: 300 }}>
                              {src.detail}
                            </p>
                            {src.highlight && (
                              <div
                                style={{
                                  marginTop: 12,
                                  padding: '8px 14px',
                                  background: 'rgba(255,100,80,0.12)',
                                  borderLeft: '3px solid rgba(255,100,80,0.7)',
                                  borderRadius: 2,
                                }}
                              >
                                <p style={{ fontSize: '0.82rem', color: 'rgba(255,150,130,0.9)', fontWeight: 600, margin: 0 }}>
                                  ⚠ {src.highlight}
                                </p>
                              </div>
                            )}
                          </div>
                        </RevealOnScroll>
                      ))}
                    </div>
                    <RevealOnScroll delay={400}>
                      <div
                        style={{
                          marginTop: 32,
                          padding: '28px 30px',
                          border: '2px solid var(--accent)',
                          background: 'rgba(212,168,67,0.06)',
                        }}
                      >
                        <h4 style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.12rem', color: 'var(--accent)', marginBottom: 14, fontWeight: 500 }}>
                          {officialSources.conclusionTitle}
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.78)', lineHeight: 2, fontWeight: 300, whiteSpace: 'pre-line' }}>
                          {officialSources.conclusionBody}
                        </p>
                      </div>
                    </RevealOnScroll>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      </div>

      {/* ════════════ TAB 1: 진짜 침향 구별 방법 ════════════ */}
      <div role="tabpanel" id={`tabpanel-1`} hidden={activeTab !== 1}>
<>
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>Authenticity · 見分け方</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>本物の沈香の見分け方</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    {auth.subtitle}
                  </p>
                </RevealOnScroll>
                {/* 구별법을 자세히 다룬 블로그 글 — 섹션 안에서 바로 이어 읽도록. */}
                {/* 조회수 바가 있으면 <p> 안에 <div> 를 둘 수 없으므로 <div> 로 감싸고, 링크마다 바를 단다. */}
                {authenticityPosts.length > 0 && authenticityViewBars && (
                  <div className={topic.inlineLinks}>
                    {authenticityPosts.map((p) => (
                      <div key={p.slug}>
                        <Link href={jaHref(`/blog/${p.slug}`)}>
                          {p.title} <span aria-hidden="true">→</span>
                        </Link>
                        {authenticityViewBars[p.slug] && <ViewBar {...authenticityViewBars[p.slug]} />}
                      </div>
                    ))}
                  </div>
                )}
                {authenticityPosts.length > 0 && !authenticityViewBars && (
                  <p className={topic.inlineLinks}>
                    {authenticityPosts.map((p) => (
                      <Link key={p.slug} href={jaHref(`/blog/${p.slug}`)}>
                        {p.title} <span aria-hidden="true">→</span>
                      </Link>
                    ))}
                  </p>
                )}
                {tabHeroes.tab1 && (
                  <RevealOnScroll delay={130}>
                    <div
                      style={{
                        marginTop: 30,
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16/9',
                        border: '1px solid rgba(212,168,67,0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        src={tabHeroes.tab1}
                        alt="本物の沈香の見分け方 — イメージ写真"
                        fill
                        sizes="(max-width: 768px) 100vw, 880px"
                        style={{ objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </RevealOnScroll>
                )}

                {/* Solution CTA — 학명·인증·산지 결론 박스. 홈에서 이동(2026-05-17). */}
                {auth.solutionCta && auth.solutionCta.title && (
                  <RevealOnScroll delay={140}>
                    <div
                      style={{
                        marginTop: 36,
                        border: '1px solid rgba(212,168,67,0.35)',
                        background: 'linear-gradient(180deg, rgba(212,168,67,0.05), rgba(212,168,67,0.01))',
                        padding: '32px 28px',
                        textAlign: 'center',
                      }}
                    >
                      <h3
                        style={{
                          fontFamily: "var(--font-serif), serif",
                          fontSize: 'clamp(1.2rem, 2.4vw, 1.7rem)',
                          fontWeight: 300,
                          letterSpacing: '-0.01em',
                          lineHeight: 1.5,
                          color: '#fff',
                          marginBottom: 26,
                        }}
                      >
                        {renderMarkedGold(auth.solutionCta.title)}
                      </h3>
                      {auth.solutionCta.pillars.length > 0 && (
                        <div
                          style={{
                            display: 'grid',
                            gap: 14,
                            gridTemplateColumns: `repeat(auto-fit, minmax(${auth.solutionCta.pillars.length > 2 ? 200 : 240}px, 1fr))`,
                            marginBottom: auth.solutionCta.buttons.length > 0 ? 24 : 0,
                            textAlign: 'left',
                          }}
                        >
                          {auth.solutionCta.pillars.map((p, i) => (
                            <div
                              key={`${p.label}-${i}`}
                              style={{
                                padding: '16px 18px',
                                border: '1px solid rgba(212,168,67,0.2)',
                                background: 'rgba(255,255,255,0.02)',
                              }}
                            >
                              <div
                                style={{
                                  fontFamily: "var(--font-mono), ui-monospace, monospace",
                                  fontSize: '0.64rem',
                                  letterSpacing: '0.26em',
                                  textTransform: 'uppercase',
                                  color: 'var(--accent)',
                                  marginBottom: 8,
                                }}
                              >
                                {p.label}
                              </div>
                              <div
                                style={{
                                  fontSize: '0.88rem',
                                  lineHeight: 1.7,
                                  color: 'var(--accent)',
                                  fontWeight: 400,
                                }}
                              >
                                {p.text}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {auth.solutionCta.buttons.length > 0 && (
                        <div style={{ display: 'inline-flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                          {auth.solutionCta.buttons.map((b, i) => {
                            const baseStyle: React.CSSProperties = {
                              padding: '14px 26px',
                              fontFamily: "var(--font-mono), ui-monospace, monospace",
                              fontSize: '0.7rem',
                              letterSpacing: '0.22em',
                              textTransform: 'uppercase',
                              textDecoration: 'none',
                            };
                            const styleVariant: React.CSSProperties = b.variant === 'outline'
                              ? { ...baseStyle, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontWeight: 500 }
                              : { ...baseStyle, background: 'var(--accent)', color: 'var(--lx-black)', border: '1px solid var(--accent)', fontWeight: 600 };
                            return (
                              <Link key={`${b.label}-${i}`} href={jaHref(b.href)} style={styleVariant}>
                                {b.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </RevealOnScroll>
                )}

                <RevealOnScroll delay={150}>
                  <p style={{ marginTop: 20 }}>{auth.intro}</p>
                </RevealOnScroll>

              </div>
            </div>
          </div>
        </section>

        {/* ━━━━━━━━━━ Chapter 02 — Species / 학명·품종 ━━━━━━━━━━ */}
        <section className={styles.chapter} data-alt="1">
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>02</div>
                <div className={styles.chapterTag}>Species · 学名・品種</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>{auth.check01Title}</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    {renderMarkedNowrap(auth.check01Body, 'c01b')}
                  </p>
                </RevealOnScroll>
                <RevealOnScroll delay={150}>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {auth.check01Sources.map((row, i) => (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          gap: 16,
                          padding: '14px 18px',
                          border: '1px solid rgba(212,168,67,0.2)',
                          background: 'rgba(212,168,67,0.03)',
                        }}
                      >
                        <span style={{ flexShrink: 0, fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.6rem', letterSpacing: '0.12em', color: 'var(--accent)', paddingTop: 3, textTransform: 'uppercase' }}>
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <div>
                          <p style={{ fontSize: '0.95rem', color: '#fff', fontWeight: 500, marginBottom: 6 }}>{row.label}</p>
                          <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.72)', lineHeight: 1.85, fontWeight: 300 }}>{renderMarkedNowrap(row.value, `c01s-${i}`)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </RevealOnScroll>

                {/* 성분명세서 텍스트 요약 */}
                {(() => {
                  const summary = auth.check01Summary ?? DEFAULT_AUTHENTICITY.check01Summary!;
                  // line1 우선 — legacy {prefix, highlight, suffix} 는 합쳐서 동일 포맷으로 변환.
                  const line1 = summary.line1 && summary.line1.length > 0
                    ? summary.line1
                    : [summary.prefix ?? '', summary.highlight ? `**${summary.highlight}**` : '', summary.suffix ?? '']
                        .filter(Boolean).join('').trim();
                  const line2 = summary.line2 ?? '';
                  if (!line1 && !line2) return null;

                  // **...** 마커 파싱 — 골드색 강조로 변환.
                  const renderLine1 = (text: string) => {
                    const parts = text.split(/(\*\*[^*]+\*\*)/g);
                    return parts.map((p, i) => {
                      if (/^\*\*[^*]+\*\*$/.test(p)) {
                        return (
                          <em key={i} style={{ color: 'var(--accent)', fontStyle: 'normal', fontWeight: 500 }}>
                            {p.slice(2, -2)}
                          </em>
                        );
                      }
                      return <span key={i}>{p}</span>;
                    });
                  };

                  return (
                    <div style={{ marginTop: 24, padding: '16px 20px', borderLeft: '2px solid rgba(212,168,67,0.4)', background: 'rgba(212,168,67,0.04)' }}>
                      <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.78)', lineHeight: 1.85, fontWeight: 300 }}>
                        {line1 && renderLine1(line1)}
                        {line1 && line2 && <br />}
                        {line2}
                      </p>
                    </div>
                  );
                })()}

              </div>
            </div>
          </div>
        </section>

        {/* ━━━━━━━━━━ Chapter 03 — Origin / 원산지 ━━━━━━━━━━ */}
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>03</div>
                <div className={styles.chapterTag}>Origin · 原産地</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>{auth.check02Title}</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    {renderWithNowrap(auth.check02Body)}
                  </p>
                </RevealOnScroll>
                <RevealOnScroll delay={150}>
                  <div
                    style={{
                      padding: '22px 26px',
                      border: '1px solid rgba(212,168,67,0.3)',
                      background: 'rgba(212,168,67,0.05)',
                      borderLeft: '4px solid var(--accent)',
                    }}
                  >
                    <p style={{ fontFamily: "var(--font-serif), serif", fontSize: '0.9rem', color: 'var(--accent)', marginBottom: 6, fontWeight: 500 }}>
                      {auth.check02QuoteSource}
                    </p>
                    <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.72)', lineHeight: 1.85, fontWeight: 300 }}>
                      {renderWithNowrap(auth.check02QuoteBody)}
                    </p>
                  </div>
                </RevealOnScroll>

                {/* 역사적 기록 — 시대별 베트남산 침향 산지 기록 (admin 편집 가능).
                    prod blob 에 신규 필드가 없는 legacy 데이터일 때 DEFAULT 로 자동 폴백.
                    사용자가 admin 에서 명시적으로 비운 경우('' / []) 는 그 의도를 존중. */}
                {(() => {
                  const eraIntro = auth.check02EraIntro !== undefined ? auth.check02EraIntro : DEFAULT_AUTHENTICITY.check02EraIntro;
                  const eras = auth.check02Eras !== undefined ? auth.check02Eras : DEFAULT_AUTHENTICITY.check02Eras;
                  const eraOutro = auth.check02EraOutro !== undefined ? auth.check02EraOutro : DEFAULT_AUTHENTICITY.check02EraOutro;
                  const hasIntro = !!(eraIntro && eraIntro.trim().length > 0);
                  const hasEras = !!(eras && eras.length > 0);
                  const hasOutro = !!(eraOutro && eraOutro.trim().length > 0);
                  if (!hasIntro && !hasEras && !hasOutro) return null;
                  return (
                    <div style={{ marginTop: 28 }}>
                      {hasIntro && (
                        <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.72)', lineHeight: 1.9, marginBottom: 18, fontWeight: 300 }}>
                          {renderMarkedGold(eraIntro!)}
                        </p>
                      )}
                      {hasEras && (
                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {eras!.map((row, i) => (
                            <li
                              key={`${row.era}-${i}`}
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'auto 1fr',
                                alignItems: 'baseline',
                                gap: 14,
                                paddingLeft: 14,
                                borderLeft: '2px solid rgba(212,168,67,0.25)',
                              }}
                            >
                              <span style={{ fontFamily: "var(--font-serif), serif", fontSize: '0.86rem', color: 'var(--accent)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                {row.era}
                              </span>
                              <span style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.8, fontWeight: 300 }}>
                                {renderWithNowrap(row.body)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {hasOutro && (
                        <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.72)', lineHeight: 1.9, marginTop: 20, fontWeight: 300 }}>
                          {renderMarkedGold(eraOutro!)}
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </section>

        {/* ━━━━━━━━━━ Chapter 04 — Documents / 증명 서류 ━━━━━━━━━━ */}
        <section className={styles.chapter} data-alt="1">
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>04</div>
                <div className={styles.chapterTag}>Documents · 証明書類</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>{auth.check03Title}</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    {renderWithNowrap(auth.check03Body)}
                  </p>
                </RevealOnScroll>
                <RevealOnScroll delay={150}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    {auth.check03Docs.map((item, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '16px 18px',
                          border: `1px solid ${item.highlight ? 'rgba(255,100,80,0.4)' : 'rgba(212,168,67,0.2)'}`,
                          background: item.highlight ? 'rgba(255,100,80,0.05)' : 'rgba(255,255,255,0.02)',
                        }}
                      >
                        <p style={{ fontFamily: "var(--font-serif), serif", fontSize: '1rem', color: item.highlight ? '#ff9080' : '#fff', fontWeight: 500, marginBottom: 8 }}>
                          {item.doc}
                        </p>
                        <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.8, fontWeight: 300 }}>
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </RevealOnScroll>
              </div>
            </div>
          </div>
        </section>
        </>
      </div>

      {/* ════════════ TAB 2: 경전에 실린 침향 ════════════ */}
      <div role="tabpanel" id={`tabpanel-2`} hidden={activeTab !== 2}>
<>
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>Scripture · 経典</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>経典にみる沈香</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    沈香は、東西の主要な経典に神聖な供物・儀礼の香りとして記されてきた貴重な香木です。
                  </p>
                </RevealOnScroll>
                {tabHeroes.tabScriptures && (
                  <RevealOnScroll delay={150}>
                    <div
                      style={{
                        marginTop: 30,
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16/9',
                        border: '1px solid rgba(212,168,67,0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        src={tabHeroes.tabScriptures}
                        alt="経典にみる沈香 — イメージ写真"
                        fill
                        sizes="(max-width: 768px) 100vw, 880px"
                        style={{ objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </RevealOnScroll>
                )}
                {scriptureIntro && (
                  <RevealOnScroll delay={200}>
                    <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 18 }}>
                      {scriptureIntro
                        .split(/\n\s*\n/)
                        .map((para) => para.trim())
                        .filter(Boolean)
                        .map((para, i) => (
                          <p
                            key={i}
                            style={{
                              fontSize: 'clamp(0.9rem, 2.5vw, 1.02rem)',
                              lineHeight: 1.95,
                              color: 'rgba(255,255,255,0.78)',
                              fontWeight: 300,
                              wordBreak: 'normal',
                              overflowWrap: 'break-word',
                            }}
                          >
                            {highlightAgarwood(para)}
                          </p>
                        ))}
                    </div>
                  </RevealOnScroll>
                )}
                {scriptures.length > 0 ? (
                  <div
                    style={{
                      marginTop: 30,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                      gap: 20,
                    }}
                  >
                    {scriptures.map((scr, i) => (
                      <RevealOnScroll key={scr.title + i} delay={(i % 6) * 60}>
                        <div
                          style={{
                            padding: 22,
                            border: '1px solid rgba(212,168,67,0.2)',
                            background: 'rgba(255,255,255,0.02)',
                            height: '100%',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                            <span
                              style={{
                                padding: '4px 10px',
                                border: '1px solid rgba(212,168,67,0.35)',
                                fontFamily: "var(--font-mono), ui-monospace, monospace",
                                fontSize: '0.62rem',
                                letterSpacing: '0.22em',
                                color: 'var(--accent)',
                                textTransform: 'uppercase',
                              }}
                            >
                              {scr.year}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)' }}>{scr.author}</span>
                          </div>
                          <h4
                            style={{
                              fontFamily: "var(--font-serif), serif",
                              fontSize: '1.05rem',
                              color: '#fff',
                              marginBottom: 6,
                              fontWeight: 400,
                              lineHeight: 1.4,
                            }}
                          >
                            {highlightAgarwood(scr.title)}
                          </h4>
                          <p
                            style={{
                              fontFamily: "var(--font-mono), ui-monospace, monospace",
                              fontSize: '0.62rem',
                              letterSpacing: '0.2em',
                              color: 'var(--accent-soft)',
                              textTransform: 'uppercase',
                              marginBottom: 10,
                            }}
                          >
                            {scr.topic}
                          </p>
                          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.8, fontWeight: 300 }}>
                            {highlightAgarwood(scr.description)}
                          </p>
                        </div>
                      </RevealOnScroll>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      marginTop: 30,
                      padding: '50px 30px',
                      textAlign: 'center',
                      border: '1px dashed rgba(212,168,67,0.25)',
                      color: 'rgba(255,255,255,0.5)',
                    }}
                  >
                    <div style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.68rem', letterSpacing: '0.28em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
                      Coming Soon
                    </div>
                    経典の資料は近日公開予定です。
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        </>
      </div>

      {/* ════════════ TAB 3: 문헌에 실린 침향 ════════════ */}
      <div role="tabpanel" id={`tabpanel-3`} hidden={activeTab !== 3}>
<>
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>Literature · 文献</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>文献にみる沈香</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    沈香は、数千年にわたり東西の医学文献に貴重な生薬として記されてきました。
                  </p>
                </RevealOnScroll>
                {tabHeroes.tab2 && (
                  <RevealOnScroll delay={150}>
                    <div
                      style={{
                        marginTop: 30,
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16/9',
                        border: '1px solid rgba(212,168,67,0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        src={tabHeroes.tab2}
                        alt="文献にみる沈香 — イメージ写真"
                        fill
                        sizes="(max-width: 768px) 100vw, 880px"
                        style={{ objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </RevealOnScroll>
                )}
                {literatures.length > 0 ? (
                  <div
                    style={{
                      marginTop: 30,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                      gap: 20,
                    }}
                  >
                    {literatures.map((lit, i) => (
                      <RevealOnScroll key={lit.title + i} delay={(i % 6) * 60}>
                        <div
                          style={{
                            padding: 22,
                            border: '1px solid rgba(212,168,67,0.2)',
                            background: 'rgba(255,255,255,0.02)',
                            height: '100%',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                            <span
                              style={{
                                padding: '4px 10px',
                                border: '1px solid rgba(212,168,67,0.35)',
                                fontFamily: "var(--font-mono), ui-monospace, monospace",
                                fontSize: '0.62rem',
                                letterSpacing: '0.22em',
                                color: 'var(--accent)',
                                textTransform: 'uppercase',
                              }}
                            >
                              {lit.year}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)' }}>{lit.author}</span>
                          </div>
                          <h4
                            style={{
                              fontFamily: "var(--font-serif), serif",
                              fontSize: '1.05rem',
                              color: '#fff',
                              marginBottom: 6,
                              fontWeight: 400,
                              lineHeight: 1.4,
                            }}
                          >
                            {lit.title}
                          </h4>
                          <p
                            style={{
                              fontFamily: "var(--font-mono), ui-monospace, monospace",
                              fontSize: '0.62rem',
                              letterSpacing: '0.2em',
                              color: 'var(--accent-soft)',
                              textTransform: 'uppercase',
                              marginBottom: 10,
                            }}
                          >
                            {lit.topic}
                          </p>
                          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.8, fontWeight: 300 }}>
                            {lit.description}
                          </p>
                        </div>
                      </RevealOnScroll>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      marginTop: 30,
                      padding: '50px 30px',
                      textAlign: 'center',
                      border: '1px dashed rgba(212,168,67,0.25)',
                      color: 'rgba(255,255,255,0.5)',
                    }}
                  >
                    <div style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.68rem', letterSpacing: '0.28em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
                      Coming Soon
                    </div>
                    文献の資料は近日公開予定です。
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        </>
      </div>

      {/* ════════════ TAB 4: 논문에 실린 침향 ════════════ */}
      <div role="tabpanel" id={`tabpanel-4`} hidden={activeTab !== 4}>
<>
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>Research · 論文</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>論文にみる沈香</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    現代の科学論文でも、沈香の成分やその特性について研究が進められています。
                  </p>
                </RevealOnScroll>
                {tabHeroes.tab3 && (
                  <RevealOnScroll delay={150}>
                    <div
                      style={{
                        marginTop: 30,
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16/9',
                        border: '1px solid rgba(212,168,67,0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        src={tabHeroes.tab3}
                        alt="論文にみる沈香 — イメージ写真"
                        fill
                        sizes="(max-width: 768px) 100vw, 880px"
                        style={{ objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </RevealOnScroll>
                )}
                {papers.length > 0 ? (
                  <>
                    <div
                      style={{
                        marginTop: 30,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: 20,
                      }}
                    >
                      {papers.map((paper, i) => {
                        // 카드에 노출되는 제목은 한글(titleKr) 우선, 없으면 원문 title.
                        const displayTitle = paper.titleKr && paper.titleKr.trim().length > 0 ? paper.titleKr : paper.title;
                        const hasSummary = !!(paper.summaryKr && paper.summaryKr.trim().length > 0);
                        return (
                          <RevealOnScroll key={paper.title + i} delay={(i % 6) * 60}>
                            <div
                              style={{
                                padding: 22,
                                border: '1px solid rgba(212,168,67,0.2)',
                                background: 'rgba(255,255,255,0.02)',
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                                <span
                                  style={{
                                    padding: '4px 10px',
                                    border: '1px solid rgba(212,168,67,0.35)',
                                    fontFamily: "var(--font-mono), ui-monospace, monospace",
                                    fontSize: '0.62rem',
                                    letterSpacing: '0.22em',
                                    color: 'var(--accent)',
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {paper.year}
                                </span>
                                {paper.citations && paper.citations !== '-' && (
                                  <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)' }}>
                                    被引用数 {paper.citations}件
                                  </span>
                                )}
                              </div>
                              <h4
                                style={{
                                  fontFamily: "var(--font-serif), serif",
                                  fontSize: '0.98rem',
                                  color: '#fff',
                                  marginBottom: 8,
                                  fontWeight: 400,
                                  lineHeight: 1.5,
                                  wordBreak: 'normal',
                                }}
                              >
                                {displayTitle}
                              </h4>
                              {paper.authors && (
                                <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.55)', marginBottom: 6, lineHeight: 1.6 }}>
                                  {paper.authors}
                                </p>
                              )}
                              <p style={{ fontFamily: "var(--font-serif), serif", fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--accent-soft)', flex: 1 }}>
                                {paper.journal}
                              </p>

                              {/* 카드 하단 버튼 영역 — 원문 보기 / 요약 보기 */}
                              {(paper.link || hasSummary) && (
                                <div
                                  style={{
                                    marginTop: 16,
                                    paddingTop: 14,
                                    borderTop: '1px solid rgba(212,168,67,0.15)',
                                    display: 'flex',
                                    gap: 8,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  {paper.link && (
                                    <a
                                      href={paper.link}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        flex: '1 1 0',
                                        minWidth: 110,
                                        textAlign: 'center',
                                        padding: '8px 12px',
                                        border: '1px solid rgba(212,168,67,0.4)',
                                        background: 'transparent',
                                        color: 'var(--accent)',
                                        fontFamily: "var(--font-mono), ui-monospace, monospace",
                                        fontSize: '0.64rem',
                                        letterSpacing: '0.18em',
                                        textTransform: 'uppercase',
                                        textDecoration: 'none',
                                        transition: 'background 200ms, color 200ms',
                                      }}
                                      onMouseEnter={(e) => {
                                        (e.currentTarget as HTMLElement).style.background = 'rgba(212,168,67,0.12)';
                                      }}
                                      onMouseLeave={(e) => {
                                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                                      }}
                                    >
                                      原文を見る →
                                    </a>
                                  )}
                                  {hasSummary && (
                                    <button
                                      type="button"
                                      onClick={() => setPaperSummaryOpen(paper)}
                                      style={{
                                        flex: '1 1 0',
                                        minWidth: 110,
                                        padding: '8px 12px',
                                        border: '1px solid var(--accent)',
                                        background: 'var(--accent)',
                                        color: 'var(--lx-black)',
                                        fontFamily: "var(--font-mono), ui-monospace, monospace",
                                        fontSize: '0.64rem',
                                        letterSpacing: '0.18em',
                                        textTransform: 'uppercase',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        transition: 'opacity 200ms',
                                      }}
                                      onMouseEnter={(e) => {
                                        (e.currentTarget as HTMLElement).style.opacity = '0.85';
                                      }}
                                      onMouseLeave={(e) => {
                                        (e.currentTarget as HTMLElement).style.opacity = '1';
                                      }}
                                    >
                                      要約を見る →
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </RevealOnScroll>
                        );
                      })}
                    </div>
                    <RevealOnScroll>
                      <p style={{ textAlign: 'center', marginTop: 50, fontSize: '0.86rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.85, fontWeight: 300 }}>
                        上記は、沈香の伝統的な利用法や科学的な研究動向を知るための代表的な論文です。
                      </p>
                    </RevealOnScroll>
                  </>
                ) : (
                  <div
                    style={{
                      marginTop: 30,
                      padding: '50px 30px',
                      textAlign: 'center',
                      border: '1px dashed rgba(212,168,67,0.25)',
                      color: 'rgba(255,255,255,0.5)',
                    }}
                  >
                    <div style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.68rem', letterSpacing: '0.28em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
                      Coming Soon
                    </div>
                    論文の資料は近日公開予定です。
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        </>
      </div>

      {/* ════════════ TAB 5: 언론에 실린 침향 ════════════
          외부 언론사 기사 인용 목록. 저작권은 각 언론사에 있으므로
          제목 + 자체 요약만 노출하고 원문 링크를 반드시 함께 제공한다.
          구조화 데이터(NewsArticle ItemList)는 서버 컴포넌트(page.tsx)가
          같은 mediaTab 데이터로 자동 생성한다. */}
      <div role="tabpanel" id={`tabpanel-5`} hidden={activeTab !== 5}>
<>
        <section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>{mediaTab.tag ?? DEFAULT_MEDIA_HEADER.tag}</div>
              </div>
              <div className={styles.chapterBody}>
                <RevealOnScroll>
                  <h2>{mediaTab.title ?? DEFAULT_MEDIA_HEADER.title}</h2>
                </RevealOnScroll>
                <RevealOnScroll delay={100}>
                  <p className={styles.chapterSubtitle}>
                    {mediaTab.subtitle ?? DEFAULT_MEDIA_HEADER.subtitle}
                  </p>
                </RevealOnScroll>
                {tabHeroes.tab4 && (
                  <RevealOnScroll delay={130}>
                    <div
                      style={{
                        marginTop: 30,
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16/9',
                        border: '1px solid rgba(212,168,67,0.2)',
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        src={tabHeroes.tab4}
                        alt="メディアが伝えた沈香 — イメージ写真"
                        fill
                        sizes="(max-width: 768px) 100vw, 880px"
                        style={{ objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  </RevealOnScroll>
                )}

                {mediaItems.length > 0 ? (
                  <>
                    <div
                      style={{
                        marginTop: 30,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: 20,
                      }}
                    >
                      {mediaItems.map((item, i) => (
                        <RevealOnScroll key={(item.link ?? item.title) + i} delay={(i % 6) * 60}>
                          <article
                            style={{
                              padding: 22,
                              border: '1px solid rgba(212,168,67,0.2)',
                              background: 'rgba(255,255,255,0.02)',
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                              <span
                                style={{
                                  padding: '4px 10px',
                                  border: '1px solid rgba(212,168,67,0.35)',
                                  fontFamily: "var(--font-mono), ui-monospace, monospace",
                                  fontSize: '0.62rem',
                                  letterSpacing: '0.16em',
                                  color: 'var(--accent)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.outlet}
                              </span>
                              {item.date && (
                                <time
                                  dateTime={toIsoDateAttr(item.date)}
                                  style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap' }}
                                >
                                  {item.date}
                                </time>
                              )}
                            </div>

                            {item.image && (
                              <div
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  aspectRatio: '16/9',
                                  marginBottom: 14,
                                  border: '1px solid rgba(212,168,67,0.15)',
                                  overflow: 'hidden',
                                }}
                              >
                                <Image
                                  src={item.image}
                                  alt={`${item.outlet} — ${item.title}`}
                                  fill
                                  sizes="(max-width: 768px) 100vw, 360px"
                                  style={{ objectFit: 'cover', display: 'block' }}
                                />
                              </div>
                            )}

                            <h4
                              style={{
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '0.98rem',
                                color: '#fff',
                                marginBottom: 10,
                                fontWeight: 400,
                                lineHeight: 1.5,
                                wordBreak: 'normal',
                              }}
                            >
                              {item.title}
                            </h4>

                            {item.summary && (
                              <p
                                style={{
                                  fontSize: '0.82rem',
                                  color: 'rgba(255,255,255,0.65)',
                                  lineHeight: 1.8,
                                  fontWeight: 300,
                                  wordBreak: 'normal',
                                  whiteSpace: 'pre-line',
                                  flex: 1,
                                }}
                              >
                                {item.summary}
                              </p>
                            )}

                            {item.link && (
                              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(212,168,67,0.15)' }}>
                                <a
                                  href={item.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: 'block',
                                    textAlign: 'center',
                                    padding: '8px 12px',
                                    border: '1px solid rgba(212,168,67,0.4)',
                                    background: 'transparent',
                                    color: 'var(--accent)',
                                    fontFamily: "var(--font-mono), ui-monospace, monospace",
                                    fontSize: '0.64rem',
                                    letterSpacing: '0.18em',
                                    textTransform: 'uppercase',
                                    textDecoration: 'none',
                                    transition: 'background 200ms',
                                  }}
                                  onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.background = 'rgba(212,168,67,0.12)';
                                  }}
                                  onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                                  }}
                                >
                                  {item.outlet}の原文を見る →
                                </a>
                              </div>
                            )}
                          </article>
                        </RevealOnScroll>
                      ))}
                    </div>

                    {/* 인용 근거 고지 — 원문 저작권 표기 + 인용 범위 명시 */}
                    <RevealOnScroll>
                      <p
                        style={{
                          marginTop: 40,
                          padding: '18px 20px',
                          border: '1px solid rgba(212,168,67,0.18)',
                          background: 'rgba(255,255,255,0.02)',
                          fontSize: '0.78rem',
                          color: 'rgba(255,255,255,0.55)',
                          lineHeight: 1.9,
                          fontWeight: 300,
                          wordBreak: 'normal',
                        }}
                      >
                        上記では、各報道機関の記事の見出しを引用し、当社による要約と原文へのリンクを掲載しています。
                        記事の著作権は各報道機関に帰属します。全文は原文リンクからご確認いただけます。
                      </p>
                    </RevealOnScroll>
                  </>
                ) : (
                  <div
                    style={{
                      marginTop: 30,
                      padding: '50px 30px',
                      textAlign: 'center',
                      border: '1px dashed rgba(212,168,67,0.25)',
                      color: 'rgba(255,255,255,0.5)',
                    }}
                  >
                    <div style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.68rem', letterSpacing: '0.28em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 10 }}>
                      Coming Soon
                    </div>
                    メディア掲載の資料は近日公開予定です。
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        </>
      </div>

      {/* ════════════ 논문 요약 모달 ════════════ */}
      {paperSummaryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${paperSummaryOpen.titleKr || paperSummaryOpen.title} — 要約`}
          onClick={() => setPaperSummaryOpen(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.78)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: '20px',
            animation: 'paperModalFade 200ms ease',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 640,
              maxHeight: '85vh',
              overflowY: 'auto',
              background: '#0e1018',
              border: '1px solid rgba(212,168,67,0.3)',
              boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(212,168,67,0.05)',
              padding: 'clamp(24px, 4vw, 36px)',
              animation: 'paperModalSlide 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <button
              type="button"
              aria-label="閉じる"
              onClick={() => setPaperSummaryOpen(null)}
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 36,
                height: 36,
                display: 'grid',
                placeItems: 'center',
                background: 'transparent',
                border: '1px solid rgba(212,168,67,0.3)',
                color: 'rgba(255,255,255,0.7)',
                cursor: 'pointer',
                fontSize: '1.1rem',
                lineHeight: 1,
                fontFamily: 'inherit',
                transition: 'background 200ms, color 200ms, border-color 200ms',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'rgba(212,168,67,0.12)';
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = 'transparent';
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(212,168,67,0.3)';
                (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.7)';
              }}
            >
              ×
            </button>

            <div
              style={{
                fontFamily: "var(--font-mono), ui-monospace, monospace",
                fontSize: '0.62rem',
                letterSpacing: '0.26em',
                color: 'var(--accent)',
                textTransform: 'uppercase',
                marginBottom: 14,
              }}
            >
              論文要約 · Paper Summary
            </div>

            <h3
              style={{
                fontFamily: "var(--font-serif), serif",
                fontSize: 'clamp(1.05rem, 2.6vw, 1.25rem)',
                color: '#fff',
                marginBottom: 8,
                fontWeight: 500,
                lineHeight: 1.5,
                wordBreak: 'normal',
              }}
            >
              {paperSummaryOpen.titleKr && paperSummaryOpen.titleKr.trim().length > 0
                ? paperSummaryOpen.titleKr
                : paperSummaryOpen.title}
            </h3>

            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                fontSize: '0.78rem',
                color: 'rgba(255,255,255,0.55)',
                marginBottom: 22,
              }}
            >
              <span style={{ fontFamily: "var(--font-serif), serif", fontStyle: 'italic', color: 'var(--accent-soft)' }}>
                {paperSummaryOpen.journal}
              </span>
              <span aria-hidden style={{ color: 'rgba(212,168,67,0.4)' }}>·</span>
              <span>{paperSummaryOpen.year}</span>
              {paperSummaryOpen.citations && paperSummaryOpen.citations !== '-' && (
                <>
                  <span aria-hidden style={{ color: 'rgba(212,168,67,0.4)' }}>·</span>
                  <span>被引用数 {paperSummaryOpen.citations}件</span>
                </>
              )}
            </div>

            <p
              style={{
                fontFamily: "var(--font-serif), serif",
                fontSize: 'clamp(0.92rem, 2.3vw, 1rem)',
                color: 'rgba(255,255,255,0.85)',
                lineHeight: 2,
                fontWeight: 300,
                wordBreak: 'normal',
                whiteSpace: 'pre-line',
              }}
            >
              {paperSummaryOpen.summaryKr}
            </p>

            {paperSummaryOpen.link && (
              <div style={{ marginTop: 26, paddingTop: 20, borderTop: '1px solid rgba(212,168,67,0.15)' }}>
                <a
                  href={paperSummaryOpen.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    padding: '10px 18px',
                    border: '1px solid var(--accent)',
                    background: 'transparent',
                    color: 'var(--accent)',
                    fontFamily: "var(--font-mono), ui-monospace, monospace",
                    fontSize: '0.66rem',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    textDecoration: 'none',
                    transition: 'background 200ms, color 200ms',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background = 'var(--accent)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--lx-black)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                  }}
                >
                  原文を見る（抄録あり） →
                </a>
              </div>
            )}
          </div>

          <style>{`
            @keyframes paperModalFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes paperModalSlide {
              from { opacity: 0; transform: translateY(12px) scale(0.98); }
              to   { opacity: 1; transform: translateY(0) scale(1); }
            }
          `}</style>
        </div>
      )}
    </>
  );
}
