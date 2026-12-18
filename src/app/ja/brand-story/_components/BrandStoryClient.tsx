'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { BrandStoryData, PromoVideoItem, UsageTab } from '@/app/brand-story/page';
import type { ShowroomData } from '@/app/showroom/page';
import ChapterCarousel from './ChapterCarousel';
import StickyTabBar from '@/components/layout/StickyTabBar';
import { useHashTab, setTabHash } from '@/lib/use-hash-tab';
import styles from '@/app/brand-story/BrandStoryClient.module.css';
import storyStyles from '@/styles/zoel/story-page.module.css';

/**
 * `*...*` 를 골드 em 으로, `\n` 을 <br/> 로 렌더링.
 * admin 에서 입력한 강조 마커를 본문 단락에 그대로 노출하기 위한 헬퍼.
 *
 * mobileOnlyBreaks=true 로 호출하면 `\n` 이 모바일에서만 줄바꿈으로
 * 표시되고, PC(>=768px)에서는 한 줄로 이어진다. 헤드라인처럼 좁은
 * 화면에서만 줄을 끊고 싶은 경우에 사용.
 */
function renderMarkedGold(text: string, keyPrefix = 'mg', mobileOnlyBreaks = false): ReactNode {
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
          key={`${keyPrefix}-${li}-em${idx++}`}
          style={{ color: 'var(--accent)', fontStyle: 'normal', fontWeight: 500 }}
        >
          {remaining.slice(start + 1, end)}
        </em>,
      );
      remaining = remaining.slice(end + 1);
    }
    return (
      <span key={`${keyPrefix}-l${li}`}>
        {parts}
        {li < lines.length - 1 && (
          mobileOnlyBreaks
            ? <span className={styles.mobileOnlyBreak}><br /></span>
            : <br />
        )}
      </span>
    );
  });
}

interface Props {
  data: BrandStoryData | null;
  showroom?: ShowroomData | null;
}

/*
 * 근거: 브랜드 공식 허브 고정 문구(BRAND_OWNER_LINE)의 출처 — 2026-10-24 확인
 * - 조엘라이프 주식회사 = 운영 법인: src/app/layout.tsx Organization.legalName,
 *   사이트 푸터 "조엘라이프(주)" · "© 2026 ZOEL LIFE Co., Ltd." (https://zoellife.com/brand-story)
 * - 대라천 '참'침향 = 조엘라이프의 브랜드: brandStory.sourceBody 첫 문단
 *   "조엘라이프는 … 프리미엄 침향 브랜드 [대라천 '참'침향]을 소개합니다" (data/db/pages.json, 라이브 /brand-story 01 THE SOURCE)
 * 2026-11-03: "대라천 공식 정보" 요약표(BRAND_FACTS)와 히어로 첫 문단(BRAND_OFFICIAL_LEAD)은 오너 지시로 페이지에서 제거.
 */
// H1 은 "조엘라이프 주식회사 공식 브랜드 + {브랜드명}" 으로 읽힌다 — 브랜드명은 뒤의 제목이 담당.
const BRAND_OWNER_LINE = '株式会社 ZOEL LIFE 公式ブランド';

const TAB_LIST = [
  'ブランドストーリー',
  '各種認証',
  '生産工程',
  'お召し上がり方・使用方法',
] as const;

/**
 * 복용 및 사용법 기본값 — 2026-08-16 /about-agarwood 에서 이동.
 * CMS(brandStory.usageTab)에 값이 있으면 그 값이 우선한다.
 */
const DEFAULT_USAGE: UsageTab = {
  tag: 'Dosage & Usage · お召し上がり方',
  title: 'お召し上がり方・使用方法',
  subtitle: '沈香製品ごとの正しいお召し上がり方と使用方法をご案内します。',
  introLines: [
    '当社の食用沈香製品（Aquilaria agallocha Roxburgh由来）の1日当たりの摂取目安量は、オイルで3mg、粉末で0.5gです。製品ごとのお召し上がり方は、以下のご案内と包装の表示事項に従ってください。',
    '採取した沈香本来の形を大切にするため、お客様からのご要望がない限り、形を変えたり加工したりすることはありません。',
    '大羅天では、「眞」沈香にトレーサビリティシステムを導入し、生産から流通まで品質を保証しています。',
  ],
  items: [
    { product: '「眞」沈香オイルカプセル', instruction: '1日1回、1回1カプセルを十分な水と一緒にお召し上がりください。食事に関係なく、毎日同じ時間にお召し上がりいただくことをおすすめします（1カプセルに沈香オイル3mg）。' },
    { product: '沈香オイル（樹脂）', instruction: '外用の場合は、製品の表示に従い、1日1〜2回、手首や鼻の下、首の後ろに塗布してください。お召し上がりいただけるのは、食用と明記された製品に限ります。' },
    { product: '沈香水（じんこうすい）', instruction: '1日1回20mlずつお飲みいただくほか、対応する加湿器などで香りをお楽しみいただくこともできます。' },
    { product: '沈香スティック', instruction: '少しずつ砕いて温熱プレートにのせ、香りをお楽しみください。香りを楽しんだ後は、お茶のようにお湯で抽出してお使いいただけます。' },
    { product: '沈香茶', instruction: '1日1回、25〜30片を熱湯で抽出してお飲みください。2煎目、3煎目もお楽しみいただけます（熱湯を注いだ瞬間に立ちのぼる香りも、ぜひお楽しみください）' },
    { product: '沈香丹（じんこうたん）', instruction: '1日1回、夕食後に沈香丹をゆっくり噛んでお召し上がりください。' },
    { product: '沈香線香', instruction: '香りを楽しむお部屋で線香を焚き、約30分後に入室して、瞑想しながら香りをお楽しみください。' },
  ],
};

/**
 * 인증 카테고리 — 데이터(cert.category)가 한국어로 남아 있어도 일본어 라벨로 표시한다.
 * 키(한국어)는 데이터 값 매칭용이라 번역하지 않는다.
 */
const CERT_CATEGORY_JA: Record<string, string> = {
  국제인증: '国際認証',
  품질인증: '品質認証',
  유기농인증: '有機認証',
  ISO인증: 'ISO認証',
  특허: '特許',
  수상: '受賞',
  사업등록: '事業登録',
};
const CERT_CATEGORIES_JA = ['国際認証', '品質認証', '有機認証', 'ISO認証', '特許', '受賞', '事業登録'] as const;
const COLOR_MAP: Record<string, string> = {
  国際認証: '#d4a843', 品質認証: '#6eb5ff', 有機認証: '#7ecb7e', オーガニック認証: '#7ecb7e',
  ISO認証: '#b8a0e8', 特許: '#ff9a6c', 受賞: '#ffd166', 事業登録: '#aaa', 事業者登録: '#aaa',
};
function certCategoryJa(category: string): string {
  return CERT_CATEGORY_JA[category] ?? category;
}

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** YouTube IFrame API 를 한 번만 로드해 window.YT 를 보장. */
function loadYouTubeApi(): Promise<unknown> {
  const w = window as unknown as { YT?: { Player?: unknown }; onYouTubeIframeAPIReady?: () => void };
  if (w.YT && w.YT.Player) return Promise.resolve(w.YT);
  return new Promise((resolve) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(w.YT);
    };
    if (!document.getElementById('yt-iframe-api')) {
      const s = document.createElement('script');
      s.id = 'yt-iframe-api';
      s.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(s);
    }
  });
}

/**
 * brand-story 05 대표 영상 전용 플레이어.
 * - 자동재생 안 함(사용자가 재생 버튼을 눌러야 시작)
 * - start 초부터 시작(캡슐 인트로 스킵)
 * - 재생 시 볼륨 50% (음소거 아님) — IFrame API 로만 가능
 */
function FeaturedYouTubePlayer({ videoId, start, title }: { videoId: string; start: number; title?: string }) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let player: { destroy?: () => void } | null = null;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !mountRef.current) return;
      const YTCtor = YT as { Player: new (el: HTMLElement, cfg: unknown) => { destroy?: () => void } };
      player = new YTCtor.Player(mountRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          start: start || 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          // autoplay 미지정 → 사용자가 직접 재생
        },
        events: {
          onReady: (e: { target: { unMute: () => void; setVolume: (v: number) => void } }) => {
            try {
              e.target.unMute();
              e.target.setVolume(50);
            } catch {
              /* noop */
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      try {
        player?.destroy?.();
      } catch {
        /* noop */
      }
    };
  }, [videoId, start]);

  return (
    <div style={{ position: 'absolute', inset: 0 }} aria-label={title}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}

function PromoVideoModal({ item, onClose }: { item: PromoVideoItem; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const ytId = item.url ? extractYouTubeId(item.url) : null;
  const driveMatch = item.url ? item.url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?[^#]*id=)([A-Za-z0-9_-]+)/) : null;
  const embedSrc = ytId
    ? `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`
    : driveMatch
      ? `https://drive.google.com/file/d/${driveMatch[1]}/preview`
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 2000,
        background: 'rgba(0,0,0,0.92)',
        display: 'grid', placeItems: 'center',
        padding: 'clamp(12px, 4vw, 40px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 1280, maxHeight: '90dvh',
          background: '#000',
          border: '1px solid rgba(212,168,67,0.35)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px', background: 'rgba(10,11,16,0.95)',
            borderBottom: '1px solid rgba(212,168,67,0.2)', gap: 16,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            {(item.source || item.date) && (
              <div
                style={{
                  fontFamily: "var(--font-mono), ui-monospace, monospace",
                  fontSize: '0.7rem', letterSpacing: '0.22em',
                  textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 4,
                }}
              >
                {[item.source, item.date].filter(Boolean).join(' · ')}
              </div>
            )}
            <h3
              style={{
                fontSize: '1.05rem', fontWeight: 500, color: '#fff',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: 0,
              }}
            >
              {item.title}
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)',
                  textDecoration: 'none', padding: '6px 12px',
                  border: '1px solid rgba(255,255,255,0.18)', borderRadius: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                元の動画 →
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="閉じる"
              style={{
                width: 36, height: 36, background: 'transparent',
                border: '1px solid rgba(255,255,255,0.25)', color: '#fff',
                fontSize: '1.1rem', cursor: 'pointer', borderRadius: 4,
              }}
            >✕</button>
          </div>
        </div>
        <div style={{ position: 'relative', aspectRatio: '16 / 9', width: '100%', background: '#000', overflow: 'hidden' }}>
          {embedSrc ? (
            <iframe
              src={embedSrc}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
              title={item.title}
            />
          ) : (
            <div
              style={{
                position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
                color: 'rgba(255,255,255,0.6)', fontSize: '0.92rem', padding: 40, textAlign: 'center',
              }}
            >
              この動画は埋め込み表示に対応していません。
            </div>
          )}
        </div>
        {item.excerpt && (
          <div
            style={{
              padding: '16px 20px', background: 'rgba(10,11,16,0.95)',
              borderTop: '1px solid rgba(212,168,67,0.15)',
              color: 'rgba(255,255,255,0.78)', fontSize: '0.92rem',
              lineHeight: 1.85, fontWeight: 300,
            }}
          >
            {item.excerpt}
          </div>
        )}
      </div>
    </div>
  );
}

export default function JaBrandStoryClient({ data, showroom }: Props) {
  const [activeTab, setActiveTab] = useState(0);
  const [activePromoVideo, setActivePromoVideo] = useState<PromoVideoItem | null>(null);

  useHashTab(
    (k) => setActiveTab(Number(k)),
    (k) => /^[0-9]+$/.test(k) && Number(k) >= 0 && Number(k) < TAB_LIST.length
  );

  const hero = data?.hero;
  const tabHeroes = data?.tabHeroes ?? {};
  const brandStoryTab = data?.brandStoryTab;
  const principle = data?.twentyYearPrinciple;
  const promoVideos = data?.promoVideos;
  const historyTab = data?.historyTab;
  const eras = historyTab?.eras ?? [];
  const certificationsTab = data?.certificationsTab;
  const certs = certificationsTab?.certs ?? [];
  const certSections = certificationsTab?.sections ?? [];
  const processTab = data?.processTab;
  const processSteps = processTab?.steps ?? [];
  const processStats = processTab?.stats ?? [];
  const processGroups = processTab?.processGroups ?? [];
  const processHeroImages = (processTab?.heroImages ?? []).filter(Boolean);
  const usageTab = data?.usageTab ?? DEFAULT_USAGE;
  const usageIntroLines = usageTab.introLines ?? DEFAULT_USAGE.introLines!;
  const usageItems = usageTab.items?.length ? usageTab.items : DEFAULT_USAGE.items;

  return (
    <div className={styles.page}>
      {/* HERO */}
      <section className={`${storyStyles.hero} orn-grain orn-grain--faint`} style={{ paddingBottom: '40px' }}>
        {hero?.heroBg && (
          <Image
            src={hero.heroBg}
            alt="大羅天「眞」沈香 ブランドストーリーのメインイメージ"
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
        <div className={storyStyles.wrap}>
          <div className={storyStyles.kicker}>{hero?.sectionTag ?? 'ブランドストーリー · Brand Story'}</div>
          <div className={storyStyles.heroMain}>
            <h1>
              {/* 고정 브랜드 귀속 문구 — Blob 편집과 무관하게 H1 첫머리에 항상 노출 */}
              <span className={styles.heroOwnerLine}>{BRAND_OWNER_LINE}</span>{' '}
              {(() => {
                const t = hero?.titleKr ?? '大羅天「眞」沈香';
                const en = hero?.titleEn;
                if (en) {
                  return <>{t}<br /><em>{en}</em></>;
                }
                // 데이터가 아직 한국어일 수도 있어 두 표기 모두 지원.
                const cutKo = t.indexOf("'참'");
                const cut = cutKo > 0 ? cutKo : t.indexOf('「眞」');
                if (cut > 0) {
                  return <>{t.slice(0, cut).trim()}<br /><em>{t.slice(cut)}</em></>;
                }
                return t;
              })()}
            </h1>
            <p className={storyStyles.lede}>
              {hero?.subtitle ??
                'ZOEL LIFEの大羅天「眞」沈香は、単なる製品ではありません。自然が数十年もの歳月をかけて育んだ贈り物です。'}
            </p>
          </div>
        </div>
      </section>

      <StickyTabBar
        tabs={TAB_LIST.map((label, i) => ({ key: String(i), label }))}
        ariaLabel="ページタブ"
        activeKey={String(activeTab)}
        onChange={(k) => {
          setActiveTab(Number(k));
          setTabHash(k);
        }}
      />

      {/* TAB 0 — Brand Story + History (통합) */}
      <div role="tabpanel" id={`tabpanel-0`} hidden={activeTab !== 0}>
<section className={styles.chapter}>
          <div className={styles.wrap}>
            {/* 01 — 브랜드 스토리 */}
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>{brandStoryTab?.sourceTag ?? 'THE SOURCE · 原料'}</div>
              </div>
              <div>
                <h2 className={styles.chapterTitle}>
                  {renderMarkedGold(brandStoryTab?.headlineTitle ?? 'ベトナム産のアガロチャ種の沈香樹のみを使用', 'ch01-title', true)}
                </h2>
                <p className={styles.chapterSubtitle}>
                  {brandStoryTab?.headlineSubtitle ?? '200haの敷地に400万本以上の沈香樹が育つ、生命の地'}
                </p>
                <div className={styles.line} style={{ margin: '20px 0 28px' }} />
                {(() => {
                  const fullBody = brandStoryTab?.sourceBody ??
                    'ベトナム5地域（ハティン・ドンナイ・ニャチャン・フーコック・ラムドン）に広がる大羅天の直営農場。\n\n200haの敷地で400万本以上の沈香樹を自ら管理し、25年にわたり育ててきました。';
                  const paragraphs = fullBody.split('\n\n');
                  const firstPara = paragraphs[0] ?? '';
                  const remaining = paragraphs.slice(1).join('\n\n');
                  return (
                    <>
                      {firstPara && (
                        <p className={styles.proofLead} style={{ marginTop: 0, marginBottom: 28 }}>
                          {renderMarkedGold(firstPara, 'src-first')}
                        </p>
                      )}
                      {tabHeroes.tab0 && (
                        <div
                          style={{
                            marginBottom: 28,
                            position: 'relative',
                            width: '100%',
                            aspectRatio: '16/9',
                            border: '1px solid rgba(212,168,67,0.2)',
                            overflow: 'hidden',
                          }}
                        >
                          <Image
                            src={tabHeroes.tab0}
                            alt="ブランドストーリー — シンボルイメージ"
                            fill
                            sizes="(max-width: 768px) 100vw, 880px"
                            style={{ objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      )}
                      {remaining && (
                        <p style={{ whiteSpace: 'pre-line', fontSize: '1rem', lineHeight: 1.95, color: 'rgba(255,255,255,0.72)', fontWeight: 300 }}>
                          {renderMarkedGold(remaining, 'src-rest')}
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* 02 — THE 20-YEAR PROOF: 왜 20년 이상된 침향나무만 고집하는가 */}
            {principle && (
              <div className={styles.chapterGrid} style={{ marginTop: 64 }}>
                <div>
                  <div className={styles.chapterNum}>02</div>
                  <div className={styles.chapterTag}>{principle.tag || 'THE 20-YEAR PROOF'}</div>
                </div>
                <div>
                  <p className={styles.proofHeadline}>
                    {renderMarkedGold(principle.headlineLead || '沈香は、高価であることが大切なのではありません。', 'ch02-lead')}
                  </p>
                  <p className={`${styles.proofHeadline} ${styles.proofHeadlineEm}`}>
                    {(() => {
                      const raw = principle.headlineBold || '産地や生産履歴を確認できる沈香であることが大切です。';
                      // *…* 마커가 없고 '確認できる沈香'(또는 미번역 데이터의 한국어 구절)이 있으면 그 부분만 골드 처리(하위 호환).
                      const goldPhrase = raw.includes('확인 가능한 침향') ? '확인 가능한 침향' : '確認できる沈香';
                      const processed = raw.includes('*') ? raw : raw.replace(goldPhrase, `*${goldPhrase}*`);
                      return renderMarkedGold(processed, 'ch02-bold');
                    })()}
                  </p>
                  {principle.subtitle && (
                    <p className={styles.proofSubtitle}>{principle.subtitle}</p>
                  )}
                  <div className={styles.line} style={{ margin: '20px 0 0' }} />
                  {principle.intro && (
                    <p className={styles.proofLead}>{principle.intro}</p>
                  )}
                  {principle.heroImage && (
                    <figure style={{ margin: 0 }}>
                      <div className={styles.proofHeroFrame}>
                        <Image
                          src={principle.heroImage}
                          alt={principle.heroCaption || '樹齢20年以上の沈香樹'}
                          fill
                          sizes="(max-width: 900px) 100vw, 880px"
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                      {principle.heroCaption && (
                        <figcaption className={styles.proofHeroCaption}>
                          {principle.heroCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}
                  {principle.sections && principle.sections.length > 0 && (
                    <div className={styles.proofGrid}>
                      {principle.sections.map((sec, i) => (
                        <article key={i} className={styles.proofCard}>
                          <div className={styles.proofCardImg}>
                            <span className={styles.proofCardLabel}>{sec.label || String.fromCharCode(65 + i)}</span>
                            {sec.image ? (
                              <Image
                                src={sec.image}
                                alt={sec.imageCaption || sec.titleKr}
                                fill
                                sizes="(max-width: 900px) 100vw, 420px"
                                style={{ objectFit: 'cover' }}
                              />
                            ) : (
                              <span className={styles.proofCardImgPlaceholder}>
                                {sec.label || String.fromCharCode(65 + i)}
                              </span>
                            )}
                          </div>
                          <div className={styles.proofCardBody}>
                            {sec.titleEn && (
                              <div className={styles.proofCardTitleEn}>{sec.titleEn}</div>
                            )}
                            <h3 className={styles.proofCardTitle}>{sec.titleKr}</h3>
                            <p className={styles.proofCardBodyText}>{sec.body}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  {principle.closing && (
                    <div className={styles.proofClosing}>
                      <p className={styles.proofClosingText}>
                        {(() => {
                          // 별표(*)로 감싼 부분을 em 으로 강조
                          const txt = principle.closing;
                          const parts = txt.split(/(\*[^*]+\*)/g);
                          return parts.map((p, i) => {
                            if (p.startsWith('*') && p.endsWith('*')) {
                              return <em key={i}>{p.slice(1, -1)}</em>;
                            }
                            return <span key={i}>{p}</span>;
                          });
                        })()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 03 — 대라천 침향 역사 (통합 섹션) */}
            <div className={`${styles.chapterGrid} ${styles.subSectionDivider}`}>
              <div>
                <div className={styles.chapterNum}>03</div>
                <div className={styles.chapterTag}>{historyTab?.tag ?? 'HISTORY · 沿革'}</div>
              </div>
              <div>
                <h2 className={styles.chapterTitle}>{historyTab?.title ?? '大羅天 沈香の歴史'}</h2>
                <div className={styles.line} style={{ margin: '24px 0' }} />
                <div className={styles.timeline}>
                  {eras.map((era, i) => (
                    <div key={era.era + i} className={styles.timelineItem}>
                      <div className={styles.timelineEra}>{era.era}</div>
                      <div>
                        <ul className={styles.timelineList}>
                          {era.items.map((it, j) => (
                            <li key={j}>{it}</li>
                          ))}
                        </ul>
                        {era.description && (
                          <p
                            style={{
                              marginTop: 14,
                              paddingTop: 14,
                              borderTop: '1px solid rgba(212,168,67,0.18)',
                              fontSize: '0.98rem',
                              color: 'rgba(255,255,255,0.78)',
                              lineHeight: 1.95,
                              fontWeight: 300,
                            }}
                          >
                            {era.description}
                          </p>
                        )}
                        {era.image && (
                          <figure style={{ margin: 0 }}>
                            <div className={styles.timelineImg}>
                              <Image
                                src={era.image}
                                alt={era.imageCaption || `${era.era} 大羅天 沈香の歴史イメージ`}
                                fill
                                sizes="(max-width: 900px) 100vw, 700px"
                                style={{ objectFit: 'cover' }}
                              />
                            </div>
                            {era.imageCaption && (
                              <figcaption className={styles.timelineImgCaption}>
                                {era.imageCaption}
                              </figcaption>
                            )}
                          </figure>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 04 — SHOWROOM (대라천 '참'침향 전시장) */}
            {showroom && (
              <div className={`${styles.chapterGrid} ${styles.subSectionDivider}`}>
                <div>
                  <div className={styles.chapterNum}>04</div>
                  <div className={styles.chapterTag}>SHOWROOM · ショールーム</div>
                </div>
                <div>
                  <h2 className={styles.chapterTitle}>
                    {showroom.intro?.title ?? '大羅天「眞」沈香 ショールーム'}
                  </h2>
                  {showroom.intro?.tag && (
                    <p className={styles.chapterSubtitle}>{showroom.intro.tag}</p>
                  )}
                  <div className={styles.line} style={{ margin: '24px 0' }} />
                  {showroom.intro?.body && (
                    <p
                      style={{
                        whiteSpace: 'pre-line',
                        fontSize: '1rem',
                        lineHeight: 1.95,
                        color: 'rgba(255,255,255,0.72)',
                        fontWeight: 300,
                        marginBottom: 16,
                      }}
                    >
                      {renderMarkedGold(showroom.intro.body, 'showroom-body')}
                    </p>
                  )}
                  {showroom.gallery && showroom.gallery.length > 0 && (
                    <ChapterCarousel
                      images={showroom.gallery.map((g) => g.src).filter(Boolean)}
                      alt="大羅天「眞」沈香 ショールーム"
                      caption={showroom.visit?.address}
                    />
                  )}
                </div>
              </div>
            )}

            {/* 05 — 대라천 '참'침향 브랜드 홍보영상 */}
            {promoVideos && promoVideos.items.length > 0 && (
              <div className={`${styles.chapterGrid} ${styles.subSectionDivider}`}>
                <div>
                  <div className={styles.chapterNum}>{promoVideos.num ?? '05'}</div>
                  <div className={styles.chapterTag}>{promoVideos.tag ?? 'VIDEOS · 映像'}</div>
                </div>
                <div>
                  <h2 className={styles.chapterTitle}>
                    {promoVideos.title ?? '大羅天「眞」沈香 ブランドPR映像'}
                  </h2>
                  {promoVideos.subtitle && (
                    <p className={styles.chapterSubtitle}>{promoVideos.subtitle}</p>
                  )}
                  <div className={styles.line} style={{ margin: '24px 0' }} />
                  {promoVideos.body && (
                    <p
                      style={{
                        whiteSpace: 'pre-line',
                        fontSize: '1rem',
                        lineHeight: 1.95,
                        color: 'rgba(255,255,255,0.72)',
                        fontWeight: 300,
                        marginBottom: 16,
                      }}
                    >
                      {renderMarkedGold(promoVideos.body, 'promo-body')}
                    </p>
                  )}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: 24,
                      marginTop: 30,
                    }}
                  >
                    {promoVideos.items.map((item, vIdx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActivePromoVideo(item)}
                        style={{
                          textAlign: 'left',
                          background: 'transparent',
                          padding: 0,
                          border: 0,
                          cursor: 'pointer',
                          color: 'inherit',
                          display: 'block',
                          width: '100%',
                        }}
                      >
                        <div
                          style={{
                            aspectRatio: '16/9',
                            position: 'relative',
                            overflow: 'hidden',
                            background: '#1a1d29',
                            border: '1px solid rgba(212,168,67,0.18)',
                          }}
                        >
                          {item.thumbnail && (
                            <Image
                              src={item.thumbnail}
                              alt={item.title}
                              fill
                              sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                              priority={vIdx === 0}
                              style={{ objectFit: 'cover' }}
                            />
                          )}
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              background: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)',
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          >
                            <div
                              style={{
                                width: 64,
                                height: 64,
                                borderRadius: '50%',
                                background: 'rgba(212,168,67,0.92)',
                                display: 'grid',
                                placeItems: 'center',
                                color: '#0a0b10',
                                fontSize: '1.6rem',
                                paddingLeft: 4,
                                boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
                              }}
                            >
                              ▶
                            </div>
                          </div>
                        </div>
                        <div style={{ padding: '14px 4px 0', color: 'rgba(255,255,255,0.78)' }}>
                          {(item.source || item.date) && (
                            <div
                              style={{
                                fontFamily: "var(--font-mono), ui-monospace, monospace",
                                fontSize: '0.66rem',
                                letterSpacing: '0.2em',
                                textTransform: 'uppercase',
                                color: 'var(--accent)',
                                marginBottom: 6,
                              }}
                            >
                              {[item.source, item.date].filter(Boolean).join(' · ')}
                            </div>
                          )}
                          <div style={{ fontSize: '0.96rem', lineHeight: 1.55, color: '#fff' }}>{item.title}</div>
                          {item.excerpt && (
                            <p style={{ marginTop: 8, fontSize: '0.86rem', lineHeight: 1.7, color: 'rgba(255,255,255,0.6)', fontWeight: 300 }}>
                              {item.excerpt}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* 썸네일 그리드 아래 — 전체 너비 대표 영상 (인라인 임베드) */}
                  {promoVideos.featuredVideoUrl && (() => {
                    const fid = extractYouTubeId(promoVideos.featuredVideoUrl);
                    const fDrive = promoVideos.featuredVideoUrl.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?[^#]*id=)([A-Za-z0-9_-]+)/);
                    // URL 의 t= / start= 초 단위 시작 지점(예: youtu.be/ID?t=3) 을 파싱.
                    // 캡슐 인트로(0~3초) 를 건너뛰고 대라천 본 영상부터 시작하기 위함.
                    const fStartMatch = promoVideos.featuredVideoUrl.match(/[?&](?:t|start)=(\d+)/);
                    const fStart = fStartMatch ? parseInt(fStartMatch[1], 10) : 0;
                    if (!fid && !fDrive) return null;
                    return (
                      <figure style={{ margin: '32px 0 0' }}>
                        <div
                          style={{
                            position: 'relative',
                            width: '100%',
                            aspectRatio: '16 / 9',
                            overflow: 'hidden',
                            background: '#000',
                            border: '1px solid rgba(212,168,67,0.22)',
                          }}
                        >
                          {fid ? (
                            <FeaturedYouTubePlayer
                              videoId={fid}
                              start={fStart}
                              title={promoVideos.featuredVideoTitle ?? '大羅天の沈香を紹介する動画'}
                            />
                          ) : (
                            <iframe
                              src={`https://drive.google.com/file/d/${fDrive![1]}/preview`}
                              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                              allowFullScreen
                              loading="lazy"
                              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                              title={promoVideos.featuredVideoTitle ?? '大羅天の沈香を紹介する動画'}
                            />
                          )}
                        </div>
                        {promoVideos.featuredVideoTitle && (
                          <figcaption
                            style={{
                              marginTop: 12,
                              fontSize: '0.92rem',
                              lineHeight: 1.6,
                              color: 'rgba(255,255,255,0.7)',
                              fontWeight: 300,
                            }}
                          >
                            {promoVideos.featuredVideoTitle}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {activePromoVideo && (
        <PromoVideoModal item={activePromoVideo} onClose={() => setActivePromoVideo(null)} />
      )}

      {/* TAB 1 — Certifications */}
      <div role="tabpanel" id={`tabpanel-1`} hidden={activeTab !== 1}>
<section className={`${styles.chapter} ${styles.chapterAlt}`}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>{certificationsTab?.tag ?? 'CERTIFICATIONS'}</div>
              </div>
              <div>
                <h2 className={styles.chapterTitle}>{certificationsTab?.title ?? '信頼の証'}</h2>
                <p className={styles.chapterSubtitle}>{certificationsTab?.subtitle ?? '世界が認める大羅天の品質'}</p>
                {tabHeroes.tab1 && (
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
                      alt="各種認証 — シンボルイメージ"
                      fill
                      sizes="(max-width: 768px) 100vw, 880px"
                      style={{ objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}
                <div className={styles.line} style={{ margin: '24px 0' }} />

            {/* 인증 카테고리 설명 섹션 (1, 2, 3 번호 카드) */}
            <div className={styles.gridAuto} style={{ marginBottom: 48 }}>
              {certSections.map((section, i) => (
                <div key={section.title + i} className={styles.card}>
                  <div className={styles.numBadge}>{i + 1}</div>
                  <div className={styles.certTitle}>{section.title}</div>
                  <ul className={styles.certList}>
                    {section.items.map((it, j) => (
                      <li key={j}>{it}</li>
                    ))}
                  </ul>
                  {section.body && (
                    <p
                      style={{
                        marginTop: 14,
                        paddingTop: 14,
                        borderTop: '1px solid rgba(212,168,67,0.18)',
                        fontSize: '0.92rem',
                        color: 'rgba(255,255,255,0.68)',
                        lineHeight: 1.85,
                        fontWeight: 300,
                      }}
                    >
                      {section.body}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* 카테고리 범례 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '28px 0 32px' }}>
              {CERT_CATEGORIES_JA.map((cat) => {
                return (
                  <span key={cat} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', border: `1px solid ${COLOR_MAP[cat]}44`, borderRadius: 999, fontSize: '0.68rem', color: COLOR_MAP[cat], fontFamily: "var(--font-mono), monospace", letterSpacing: '0.1em' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: COLOR_MAP[cat], flexShrink: 0 }} />
                    {cat}
                  </span>
                );
              })}
            </div>

            {/* 인증서 액자 갤러리 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 190px), 1fr))',
                gap: 32,
                margin: '0 0 48px',
                alignItems: 'start',
              }}
            >
              {certs.map((cert, i) => {
                const categoryLabel = certCategoryJa(cert.category);
                const accentColor = COLOR_MAP[categoryLabel] ?? '#d4a843';
                return (
                  <div
                    key={i}
                    style={{ display: 'flex', flexDirection: 'column' }}
                  >
                    {/* 액자 최외곽: 프레임 몸체 */}
                    <div
                      style={{
                        position: 'relative',
                        background: `linear-gradient(160deg, #2e2610 0%, #1a1508 40%, #261f0c 70%, #12100a 100%)`,
                        padding: '10px',
                        boxShadow: `
                          0 2px 4px rgba(0,0,0,0.9),
                          0 8px 28px rgba(0,0,0,0.65),
                          inset 0 1px 0 ${accentColor}55,
                          inset 0 -1px 0 rgba(0,0,0,0.6),
                          inset 1px 0 0 ${accentColor}33,
                          inset -1px 0 0 ${accentColor}33
                        `,
                        outline: `1px solid ${accentColor}66`,
                        outlineOffset: '-1px',
                        transition: 'transform 240ms ease, box-shadow 240ms ease',
                      }}
                      onMouseEnter={(e) => {
                        const el = e.currentTarget as HTMLDivElement;
                        el.style.transform = 'translateY(-6px)';
                        el.style.boxShadow = `
                          0 2px 4px rgba(0,0,0,0.9),
                          0 16px 40px ${accentColor}28,
                          0 6px 16px rgba(0,0,0,0.7),
                          inset 0 1px 0 ${accentColor}77,
                          inset 0 -1px 0 rgba(0,0,0,0.6),
                          inset 1px 0 0 ${accentColor}44,
                          inset -1px 0 0 ${accentColor}44
                        `;
                      }}
                      onMouseLeave={(e) => {
                        const el = e.currentTarget as HTMLDivElement;
                        el.style.transform = 'translateY(0)';
                        el.style.boxShadow = `
                          0 2px 4px rgba(0,0,0,0.9),
                          0 8px 28px rgba(0,0,0,0.65),
                          inset 0 1px 0 ${accentColor}55,
                          inset 0 -1px 0 rgba(0,0,0,0.6),
                          inset 1px 0 0 ${accentColor}33,
                          inset -1px 0 0 ${accentColor}33
                        `;
                      }}
                    >
                      {/* 프레임 테두리 선 — 이중 테두리 효과 */}
                      <div style={{
                        position: 'absolute', inset: 4,
                        border: `1px solid ${accentColor}44`,
                        pointerEvents: 'none',
                      }} />

                      {/* 네 모서리 L자 장식 */}
                      {(['tl','tr','bl','br'] as const).map((pos) => (
                        <span key={pos} style={{
                          position: 'absolute',
                          width: 16, height: 16,
                          top: pos.startsWith('t') ? 2 : undefined,
                          bottom: pos.startsWith('b') ? 2 : undefined,
                          left: pos.endsWith('l') ? 2 : undefined,
                          right: pos.endsWith('r') ? 2 : undefined,
                          borderTop: pos.startsWith('t') ? `2px solid ${accentColor}` : undefined,
                          borderBottom: pos.startsWith('b') ? `2px solid ${accentColor}` : undefined,
                          borderLeft: pos.endsWith('l') ? `2px solid ${accentColor}` : undefined,
                          borderRight: pos.endsWith('r') ? `2px solid ${accentColor}` : undefined,
                          pointerEvents: 'none',
                        }} />
                      ))}

                      {/* 내부 매트 (passe-partout) — 크림색 여백 */}
                      <div style={{
                        border: `1px solid ${accentColor}55`,
                        padding: '6px',
                        background: 'linear-gradient(160deg, #faf7f0, #f2ede3)',
                        boxShadow: `inset 0 0 12px rgba(0,0,0,0.12)`,
                      }}>
                        {/* 인증서 이미지 — 가로세로 비율 자동 유지 */}
                        <Image
                          src={cert.thumb}
                          alt={cert.name}
                          width={0}
                          height={0}
                          sizes="(max-width: 480px) 90vw, (max-width: 768px) 42vw, (max-width: 1200px) 25vw, 220px"
                          style={{ width: '100%', height: 'auto', display: 'block' }}
                        />
                      </div>

                      {/* 카테고리 배지 */}
                      <div style={{
                        position: 'absolute', top: 13, right: 13,
                        padding: '2px 7px',
                        background: `rgba(0,0,0,0.7)`,
                        border: `1px solid ${accentColor}88`,
                        borderRadius: 999,
                        fontFamily: "var(--font-mono), monospace",
                        fontSize: '0.52rem',
                        letterSpacing: '0.14em',
                        color: accentColor,
                        backdropFilter: 'blur(4px)',
                      }}>
                        {categoryLabel}
                      </div>
                    </div>

                    {/* 명판 (Nameplate) */}
                    <div style={{
                      marginTop: 0,
                      background: 'linear-gradient(to bottom, #1a1712, #110f0a)',
                      border: `1px solid ${accentColor}44`,
                      borderTop: 'none',
                      padding: '9px 10px 10px',
                      textAlign: 'center',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    }}>
                      <div style={{
                        width: 28, height: 1,
                        background: `linear-gradient(to right, transparent, ${accentColor}88, transparent)`,
                        margin: '0 auto 7px',
                      }} />
                      <p style={{
                        fontFamily: "var(--font-serif), serif",
                        fontSize: '0.78rem',
                        color: '#f0e8d0',
                        fontWeight: 500,
                        lineHeight: 1.5,
                        marginBottom: 4,
                        wordBreak: 'keep-all',
                      }}>
                        {cert.name}
                      </p>
                      <p style={{
                        fontFamily: "var(--font-mono), monospace",
                        fontSize: '0.55rem',
                        letterSpacing: '0.1em',
                        color: `${accentColor}bb`,
                        lineHeight: 1.4,
                      }}>
                        {cert.nameEn}
                      </p>
                      {(cert.certNumber || cert.issuer || cert.validity) && (
                        <div style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: `1px dashed ${accentColor}33`,
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}>
                          {cert.certNumber && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                              <span style={{
                                flexShrink: 0,
                                fontFamily: "var(--font-mono), monospace",
                                fontSize: '0.46rem',
                                letterSpacing: '0.16em',
                                color: `${accentColor}99`,
                                textTransform: 'uppercase',
                              }}>NO.</span>
                              <span style={{
                                fontSize: '0.6rem',
                                lineHeight: 1.45,
                                color: '#d4cdb4',
                                wordBreak: 'break-word',
                              }}>{cert.certNumber}</span>
                            </div>
                          )}
                          {cert.issuer && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                              <span style={{
                                flexShrink: 0,
                                fontFamily: "var(--font-mono), monospace",
                                fontSize: '0.46rem',
                                letterSpacing: '0.16em',
                                color: `${accentColor}99`,
                                textTransform: 'uppercase',
                              }}>発行</span>
                              <span style={{
                                fontSize: '0.6rem',
                                lineHeight: 1.45,
                                color: '#cfc9b3',
                                wordBreak: 'break-word',
                              }}>{cert.issuer}</span>
                            </div>
                          )}
                          {cert.validity && (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'baseline' }}>
                              <span style={{
                                flexShrink: 0,
                                fontFamily: "var(--font-mono), monospace",
                                fontSize: '0.46rem',
                                letterSpacing: '0.16em',
                                color: `${accentColor}99`,
                                textTransform: 'uppercase',
                              }}>期間</span>
                              <span style={{
                                fontSize: '0.6rem',
                                lineHeight: 1.45,
                                color: '#cfc9b3',
                                wordBreak: 'break-word',
                              }}>{cert.validity}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* TAB 2 — Process */}
      <div role="tabpanel" id={`tabpanel-2`} hidden={activeTab !== 2}>
<section className={`${styles.chapter} ${styles.chapterAlt}`}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>{processTab?.tag ?? 'PRODUCTION PROCESS'}</div>
              </div>
              <div>
                <h2 className={styles.chapterTitle}>{processTab?.title ?? '生産工程'}</h2>
                <p className={styles.chapterSubtitle}>{processTab?.subtitle ?? 'ベトナムの直営農場から完成品まで — 最低26年の記録'}</p>

                {/* Total time — subtitle 바로 아래로 이동 (이전 위치는 Stats 위) */}
                <div className={styles.totalTime} style={{ marginTop: 28 }}>
                  <div className={styles.totalLabel}>{processTab?.totalTimeLabel ?? 'TOTAL PROCESS TIME'}</div>
                  <div className={styles.totalValue}>{processTab?.totalTimeValue ?? '26+ Years'}</div>
                  <div className={styles.totalDesc}>{processTab?.totalTimeDesc ?? '植樹から最終出荷まで、最低26年の歳月が生み出す価値'}</div>
                </div>

                {processHeroImages.length > 0 ? (
                  <div style={{ marginTop: 30 }}>
                    <ChapterCarousel
                      images={processHeroImages}
                      alt="生産工程 代表イメージ"
                      aspect="4/3"
                      autoplay={5000}
                    />
                  </div>
                ) : tabHeroes.tab2 ? (
                  <div
                    style={{
                      marginTop: 30,
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '16/9',
                      border: '1px solid rgba(212,168,67,0.2)',
                      overflow: 'hidden',
                      background: '#0a0b10',
                    }}
                  >
                    <Image
                      src={tabHeroes.tab2}
                      alt="生産工程 — 代表イメージ"
                      fill
                      sizes="(max-width: 768px) 100vw, 880px"
                      style={{ objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                ) : null}
                <div className={styles.line} style={{ margin: '24px 0' }} />

            {/* Stats */}
            {processStats.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, margin: 0 }}>
                {processStats.map((s) => (
                  <div key={s.label} style={{ padding: '20px 16px', border: '1px solid rgba(212,168,67,0.25)', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
                    <div style={{ fontFamily: "var(--font-serif), serif", fontSize: '1.6rem', color: 'var(--accent)', fontWeight: 400, lineHeight: 1, marginBottom: 8 }}>{s.value}</div>
                    <div style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: '0.6rem', letterSpacing: '0.22em', color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* fallback: processGroups 미설정 시 기존 단순 스텝 그리드 (우측 컬럼 안에 유지) */}
            {processGroups.length === 0 && (
              <div className={styles.stepGrid}>
                {processSteps.map((step, i) => (
                  <div key={i} className={styles.stepCard}>
                    <div className={styles.stepNum}>{i + 1}</div>
                    <div className={styles.stepTxt}>{step}</div>
                  </div>
                ))}
              </div>
            )}

            {/* (Total time 블록은 위로 이동 — subtitle 바로 아래) */}

            {/* Factory Footage 섹션은 /media 갤러리(01 영상 갤러리) 로 이동 */}
              </div>
            </div>

            {/* 두 개 공정 섹션 — 상위 chapterGrid 밖에서 각각 별도의 2열 chapterGrid row 로 렌더링 (02, 03 …) */}
            {processGroups.map((group, gi) => (
              <div key={gi} className={styles.processGroupChapterRow}>
                <div className={styles.chapterGrid}>
                  <div>
                    <div className={styles.chapterNum}>{String(gi + 2).padStart(2, '0')}</div>
                    {group.titleEn && <div className={styles.chapterTag}>{group.titleEn}</div>}
                  </div>
                  <div>
                    <h3 className={styles.chapterTitle}>{group.title}</h3>
                    {group.description && (
                      <p className={styles.chapterSubtitle}>{group.description}</p>
                    )}
                    {group.body && (
                      <p style={{ whiteSpace: 'pre-line', fontSize: '1rem', lineHeight: 1.95, color: 'rgba(255,255,255,0.72)', fontWeight: 300, marginBottom: 24 }}>
                        {group.body}
                      </p>
                    )}
                    <div className={styles.processGroupLayout}>
                      <div className={styles.stepGridDetailed}>
                        {group.steps.map((step, si) => (
                          <div key={si} className={styles.stepCardDetailed}>
                            <div className={styles.stepCardImg}>
                              {step.image ? (
                                <Image
                                  src={step.image}
                                  alt={`${group.title} ${step.name}`}
                                  fill
                                  sizes="(max-width: 580px) 50vw, (max-width: 1050px) 33vw, 25vw"
                                  style={{ objectFit: 'cover' }}
                                />
                              ) : (
                                <span className={styles.stepCardImgPlaceholder}>{String(si + 1).padStart(2, '0')}</span>
                              )}
                            </div>
                            <div className={styles.stepCardBody}>
                              <div className={styles.stepNum} style={{ margin: '0 0 6px' }}>{String(si + 1).padStart(2, '0')}</div>
                              <div className={styles.stepCardName}>{step.name}</div>
                              {step.duration && <div className={styles.stepCardDuration}>{step.duration}</div>}
                              {step.desc && <div className={styles.stepCardDesc}>{step.desc}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* TAB 3 — 복용 및 사용법 (2026-08-16 /about-agarwood 에서 이동) */}
      <div role="tabpanel" id={`tabpanel-3`} hidden={activeTab !== 3}>
<section className={styles.chapter}>
          <div className={styles.wrap}>
            <div className={styles.chapterGrid}>
              <div>
                <div className={styles.chapterNum}>01</div>
                <div className={styles.chapterTag}>{usageTab.tag ?? DEFAULT_USAGE.tag}</div>
              </div>
              <div>
                <h2 className={styles.chapterTitle}>{usageTab.title ?? DEFAULT_USAGE.title}</h2>
                <p className={styles.chapterSubtitle}>{usageTab.subtitle ?? DEFAULT_USAGE.subtitle}</p>

                {tabHeroes.tab3 && (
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
                      alt="お召し上がり方・使用方法 — シンボルイメージ"
                      fill
                      sizes="(max-width: 768px) 100vw, 880px"
                      style={{ objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                )}

                <div style={{ marginTop: 24, marginBottom: 36, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {usageIntroLines.map((line, i) => (
                    <p
                      key={i}
                      style={{
                        fontSize: '0.9rem',
                        color: 'rgba(255,255,255,0.7)',
                        lineHeight: 1.85,
                        fontWeight: 300,
                        paddingLeft: 14,
                        borderLeft: '2px solid rgba(212,168,67,0.35)',
                        wordBreak: 'keep-all',
                      }}
                    >
                      {line}
                    </p>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {usageItems.map((item, i) => (
                    <div
                      key={item.product + i}
                      style={{
                        display: 'flex',
                        gap: 20,
                        padding: '20px 0',
                        borderBottom: '1px solid rgba(212,168,67,0.15)',
                        alignItems: 'flex-start',
                      }}
                    >
                      <div style={{ flexShrink: 0, minWidth: 100 }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '5px 12px',
                            border: '1px solid rgba(212,168,67,0.4)',
                            fontFamily: "var(--font-mono), ui-monospace, monospace",
                            fontSize: '0.65rem',
                            letterSpacing: '0.12em',
                            color: 'var(--accent)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.product}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.88rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.85, fontWeight: 300, wordBreak: 'keep-all' }}>
                        {item.instruction}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
