'use client';

import ClickStat from '@/components/analytics/ClickStat';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { pickFeed, type FeedFilter, type FeedItem } from '@/lib/home-feed';
import { jaHref } from '@/lib/ja/href';
// 타입만 가져온다 — page-metrics 는 서버 전용(next/cache·crypto)이라 값 import 를 하면 클라이언트 번들로 끌려온다.
import type { JaPageMetric } from '@/lib/ja/page-metrics';
import ViewBar from '../_components/ViewBar';
import styles from '@/app/page.module.css';

/**
 * 일본어판 메인 홈(/ja, 벤토 그리드) 클라이언트 조각 모음 — src/app/BentoClient.tsx 의 일본어판.
 * 마크업·CSS·동작은 원본과 같고, 문구(라벨·aria)와 내부 링크(jaHref)만 다르다.
 *
 * - BentoRoot: 스크롤 등장(reveal)·타일 스포트라이트·유튜브 모달을 한곳에서 관리한다.
 * - 움직임은 전부 `prefers-reduced-motion: reduce` 에서 멈춘다 — 자동 재생·카운트업 없이 최종 상태만 보여 준다.
 */

export interface VideoItem {
  id: string;
  title: string;
  date: string;
  thumbnail: string;
}

interface VideoCtx {
  videos: VideoItem[];
  open: (index: number) => void;
}

export const VideoContext = createContext<VideoCtx>({ videos: [], open: () => {} });

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ───────────── 루트: reveal + 스포트라이트 + 모달 ───────────── */

export function BentoRoot({
  videos,
  className,
  children,
}: {
  videos: VideoItem[];
  className?: string;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const open = useCallback((i: number) => setPlaying(i), []);
  const close = useCallback(() => setPlaying(null), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const tiles = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (prefersReducedMotion()) {
      tiles.forEach((t) => t.setAttribute('data-in', ''));
      return;
    }

    // 첫 화면 안의 타일은 곧바로, 나머지는 스크롤로 들어올 때 차례로 등장시킨다.
    const vh = window.innerHeight;
    let batch = 0;
    tiles.forEach((t) => {
      const r = t.getBoundingClientRect();
      if (r.top < vh * 0.95 && r.bottom > 0) {
        t.style.setProperty('--d', `${batch++ * 70}ms`);
        t.setAttribute('data-in', '');
      }
    });
    root.setAttribute('data-fx', 'on');

    const io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target as HTMLElement;
          el.style.setProperty('--d', `${n++ * 70}ms`);
          el.setAttribute('data-in', '');
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    tiles.forEach((t) => {
      if (!t.hasAttribute('data-in')) io.observe(t);
    });

    // 커서를 따라가는 스포트라이트 — 좌표를 CSS 변수로만 넘기고 그리기는 CSS 가 한다.
    let raf = 0;
    let last: PointerEvent | null = null;
    const onMove = (e: PointerEvent) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!last) return;
        const tile = (last.target as HTMLElement | null)?.closest<HTMLElement>('[data-tile]');
        if (!tile) return;
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--x', `${last.clientX - r.left}px`);
        tile.style.setProperty('--y', `${last.clientY - r.top}px`);
      });
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      io.disconnect();
      root.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <VideoContext.Provider value={{ videos, open }}>
      <div ref={rootRef} className={className}>
        {children}
      </div>
      {playing !== null && videos[playing] && <VideoModal video={videos[playing]} onClose={close} />}
    </VideoContext.Provider>
  );
}

/* ───────────── 유튜브 모달 (가로 16:9) ───────────── */

function VideoModal({ video, onClose }: { video: VideoItem; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={video.title} className={styles.modal} onClick={onClose}>
      <div className={styles.modalBody} onClick={(e) => e.stopPropagation()}>
        <iframe
          className={styles.modalFrame}
          src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
        <div className={styles.modalBar}>
          <span className={styles.modalTitle}>{video.title}</span>
          <button ref={closeRef} type="button" onClick={onClose} className={styles.modalClose} aria-label="閉じる">
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── 최신 유튜브 영상 타일 ───────────── */

export function LatestVideo() {
  const { videos, open } = useContext(VideoContext);
  const [idx, setIdx] = useState(0);
  const [hold, setHold] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const count = videos.length;

  // 화면 안에 있고 커서가 올라가 있지 않을 때만 7초마다 다음 영상으로 넘긴다.
  useEffect(() => {
    if (count < 2 || prefersReducedMotion()) return;
    const el = boxRef.current;
    if (!el) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(el);
    const t = window.setInterval(() => {
      if (visible && !hold) setIdx((i) => (i + 1) % count);
    }, 7000);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [count, hold]);

  if (count === 0) return null;
  const v = videos[idx];
  const step = (d: number) => setIdx((i) => (i + d + count) % count);

  return (
    <div
      ref={boxRef}
      className={styles.ytBox}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
    >
      {/* 배경은 같은 썸네일을 흐리게 깔아 타일 전체를 채운다 */}
      <div className={styles.ytBackdrop} aria-hidden="true">
        {videos.map((s, i) => (
          <Image
            key={s.id}
            src={s.thumbnail}
            alt=""
            fill
            sizes="30vw"
            className={styles.ytBackdropImg}
            data-active={i === idx ? '' : undefined}
          />
        ))}
      </div>

      <div className={styles.ytTop}>
        <span className={styles.chip}>
          <YoutubeMark size={14} /> YouTube
        </span>
        <span className={styles.ytCount}>
          {String(idx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>

      <button type="button" className={styles.ytFrame}
        data-track-id={`ja:home:yt:${v.id}`}
        onClick={() => open(idx)} aria-label={`${v.title}を再生`}>
        {videos.map((s, i) => (
          <Image
            key={s.id}
            src={s.thumbnail}
            alt=""
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1099px) 45vw, 420px"
            className={styles.ytFrameImg}
            data-active={i === idx ? '' : undefined}
          />
        ))}
        <span className={styles.playBtn} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path fill="currentColor" d="M8 5.5v13l11-6.5z" />
          </svg>
        </span>
      </button>

      <div className={styles.ytBottom}>
        <div className={styles.ytMeta}>
          <span className={styles.ytTitle} key={v.id}>
            {v.title}
          </span>
          <span className={styles.ytDate}>{v.date}</span>
          <ClickStat id={`ja:home:yt:${v.id}`} />
        </div>
        {count > 1 && (
          <div className={styles.miniCtl}>
            <button type="button" onClick={() => step(-1)} aria-label="前の動画">
              ‹
            </button>
            <button type="button" onClick={() => step(1)} aria-label="次の動画">
              ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── 공식 채널 영상 한 칸 (16:9) ───────────── */

export function VideoThumb({ index }: { index: number }) {
  const { videos, open } = useContext(VideoContext);
  const v = videos[index];
  if (!v) return null;
  return (
    <button type="button" className={styles.chThumb}
      data-track-id={`ja:home:ch:${v.id}`}
      onClick={() => open(index)} aria-label={`${v.title}を再生`}>
      <span className={styles.chThumbImg}>
        <Image src={v.thumbnail} alt="" fill sizes="(max-width: 640px) 90vw, 360px" style={{ objectFit: 'cover' }} />
        <span className={styles.chPlay} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M8 5.5v13l11-6.5z" />
          </svg>
        </span>
      </span>
      <span className={styles.chTitle}>{v.title}</span>
      <span className={styles.chDate}>{v.date}</span>
      <ClickStat id={`ja:home:ch:${v.id}`} />
    </button>
  );
}

/* ───────────── 새로 올라온 소식 — 블로그 + 유튜브(두 채널) 통합 ───────────── */

const FEED_TABS: { key: FeedFilter; label: string }[] = [
  { key: 'all', label: 'すべて' },
  { key: 'blog', label: 'ブログ' },
  { key: 'video', label: 'YouTube' },
];

/**
 * 블로그 글과 유튜브 영상을 한 칸에 최신순으로 섞어 보여 준다.
 * '전체'는 영상이 몰려도 블로그가 최소 2개 남는다(pickFeed). 영상 카드는 공용 유튜브 모달로 연다.
 */
export function NewsFeed({
  items,
  limit = 5,
  head,
  viewMetrics,
}: {
  items: FeedItem[];
  limit?: number;
  head?: ReactNode;
  /** 블로그 글 slug(FeedItem.key) 별 조회수 지표. 없으면 바를 그리지 않는다. */
  viewMetrics?: Record<string, JaPageMetric>;
}) {
  const { open } = useContext(VideoContext);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const shown = pickFeed(items, filter, limit);
  // 바 길이: 지금 보이는 블로그 글들 안의 최대 30일 조회수 대비 비율 (page-metrics 의 toRatios 와 같은 계산).
  const maxPv30 = viewMetrics
    ? Math.max(0, ...shown.filter((it) => it.kind === 'blog').map((it) => viewMetrics[it.key]?.pv30 ?? 0))
    : 0;

  const card = (it: FeedItem) => {
    // SPEC-20261216-thumb-clicks: GA4 content_id for this card.
    const trackId = `ja:feed:${it.kind === 'video' ? 'yt' : 'blog'}:${it.key}`;
    const vm = it.kind === 'blog' ? viewMetrics?.[it.key] : undefined;
    const body = (
      <>
        <span className={styles.feedThumb}>
          <Image src={it.image} alt="" fill sizes="(max-width: 640px) 44vw, 180px" style={{ objectFit: 'cover' }} />
          <span className={it.kind === 'video' ? `${styles.feedBadge} ${styles.feedBadgeYt}` : styles.feedBadge}>
            {it.kind === 'video' ? '▶ YouTube' : 'ブログ'}
          </span>
          {it.kind === 'video' && (
            <span className={styles.feedPlay} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14">
                <path fill="currentColor" d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
          )}
        </span>
        {vm && <ViewBar ratio={maxPv30 > 0 ? Math.max(0, vm.pv30) / maxPv30 : 0} {...vm} />}
        <span className={styles.feedTitle}>{it.title}</span>
        <span className={styles.feedMeta}>
          {it.date}
          {it.source ? `・${it.source}` : ''}
        </span>
        <ClickStat id={trackId} />
      </>
    );
    return it.kind === 'video' ? (
      <button
        type="button"
        className={styles.feedCard}
        data-track-id={trackId}
        onClick={() => open(it.videoIndex ?? 0)} aria-label={`${it.title}を再生`}>
        {body}
      </button>
    ) : (
      <Link href={jaHref(it.href ?? '/blog')} className={styles.feedCard} data-track-id={trackId}>
        {body}
      </Link>
    );
  };

  // '더 보기'는 고른 탭을 따라간다 — 유튜브 탭이면 영상 모음(/videos), 그 외엔 블로그.
  const moreHref = jaHref(filter === 'video' ? '/videos' : '/blog');

  return (
    <>
      {head !== undefined && (
        <div className={styles.tileHead}>
          {head}
          <Link href={moreHref} className={styles.more}>
            もっと見る →
          </Link>
        </div>
      )}
      <div className={styles.feedTabs} role="group" aria-label="お知らせの種類">
        {FEED_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={styles.feedTab}
            aria-pressed={filter === t.key}
            onClick={() => setFilter(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ul className={styles.feedList}>
        {shown.map((it) => (
          <li key={`${it.kind}-${it.key}`}>{card(it)}</li>
        ))}
      </ul>
    </>
  );
}

/* ───────────── 인스타그램 릴스 커버 (가운데 크게 + 양옆 살짝) ───────────── */

export interface ReelItem {
  id: string;
  permalink: string;
  image: string;
  caption: string;
}

/**
 * 릴스 커버는 9:16 세로에 글씨가 얹혀 있어 정사각으로 자르면 문구가 잘린다.
 * 세로 비율 그대로 가운데 한 장 + 양옆 한 장씩 보여 주고, 3.5초마다 다음 릴스로 돌린다.
 */
export function IgReels({ posts }: { posts: ReelItem[] }) {
  const [idx, setIdx] = useState(0);
  const [hold, setHold] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const count = posts.length;

  useEffect(() => {
    if (count < 2 || prefersReducedMotion()) return;
    const el = boxRef.current;
    if (!el) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(el);
    const t = window.setInterval(() => {
      if (visible && !hold) setIdx((i) => (i + 1) % count);
    }, 3500);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [count, hold]);

  if (count === 0) return null;
  const half = Math.floor(count / 2);

  return (
    <div
      ref={boxRef}
      className={styles.igReels}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div className={styles.igStage}>
        {posts.map((p, i) => {
          // 현재 카드 기준 상대 위치 (-2 … 2). 1 을 넘는 카드는 뒤에 숨긴다.
          const off = ((i - idx + count + half) % count) - half;
          const shown = Math.abs(off) <= 1;
          return (
            <a
              key={p.id}
              href={p.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.igCard}
              data-track-id={`ja:home:ig:${p.id}`}
              style={{ ['--off' as string]: off, ['--abs' as string]: Math.abs(off) }}
              data-center={off === 0 ? '' : undefined}
              aria-hidden={shown ? undefined : true}
              tabIndex={shown ? undefined : -1}
              aria-label={`Instagramリール：${p.caption}`}
            >
              <Image src={p.image} alt="" fill sizes="(max-width: 640px) 60vw, 220px" className={styles.igCardImg} />
              <span className={styles.igReelMark} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="12" height="12">
                  <path fill="currentColor" d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            </a>
          );
        })}
      </div>
      <div className={styles.igFoot}>
        <span className={styles.igCaption} key={posts[idx].id}>
          {posts[idx].caption}
        </span>
        <ClickStat id={`ja:home:ig:${posts[idx].id}`} />
        <span className={styles.igDots}>
          {posts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-label={`${i + 1}番目のリールを見る`}
              aria-current={i === idx ? 'true' : undefined}
              onClick={() => setIdx(i)}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/* ───────────── 영상 ───────────── */

/**
 * 히어로 타일 전용 자동 재생 영상.
 * SSR 에 autoPlay 를 박지 않고, 움직임 줄이기 설정을 확인한 뒤에만 재생한다.
 * 화면 밖으로 나가면 멈춰 CPU·데이터를 아낀다.
 */
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || prefersReducedMotion()) return;
    // 화면 아래로 내려간 타일이 스크롤 전에 영상을 미리 받지 않도록, 가까워질 때 로딩을 시작한다.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          v.preload = 'auto';
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className={styles.media}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}

/**
 * 커서를 올리면(터치 기기는 화면 중앙에 들어오면) 재생하는 영상.
 * 처음엔 preload="none" + poster 만 받아 첫 로딩에 영상 바이트를 쓰지 않는다.
 * 영상은 5MB 이하로 다시 인코딩한 루프를 쓴다(page.tsx 의 VIDEO).
 */
export function HoverVideo({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || prefersReducedMotion()) return;
    const tile = v.closest<HTMLElement>('[data-tile]');
    if (!tile) return;
    const play = () => {
      v.play()
        .then(() => setOn(true))
        .catch(() => {});
    };
    const stop = () => {
      v.pause();
      setOn(false);
    };
    if (window.matchMedia('(hover: hover)').matches) {
      tile.addEventListener('pointerenter', play);
      tile.addEventListener('pointerleave', stop);
      tile.addEventListener('focusin', play);
      tile.addEventListener('focusout', stop);
      return () => {
        tile.removeEventListener('pointerenter', play);
        tile.removeEventListener('pointerleave', stop);
        tile.removeEventListener('focusin', play);
        tile.removeEventListener('focusout', stop);
        v.pause();
      };
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.7 });
    io.observe(tile);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className={`${styles.media} ${styles.hoverVideo}`}
      data-on={on ? '' : undefined}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}

/* ───────────── 숫자 카운트업 ───────────── */

/** 서버 렌더는 최종 숫자 — JS 가 없거나 움직임 줄이기면 그대로 둔다. */
export function CountUp({ value, duration = 1400 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    setN(0);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setN(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} className={styles.countNum}>
      {n}
    </span>
  );
}

/* ───────────── 아이콘 ───────────── */

export function YoutubeMark({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        fill="currentColor"
        d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"
      />
    </svg>
  );
}
