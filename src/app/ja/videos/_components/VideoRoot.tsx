'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { VideoItem } from '@/app/BentoClient';
import styles from '@/app/page.module.css';

/**
 * /ja/videos 전용 루트 — 원본 BentoRoot(src/app/BentoClient.tsx)의 유튜브 모달 부분만 옮겨
 * 모달 닫기 버튼 aria-label 을 일본어로 바꾼 사본. 스타일은 원본 CSS 모듈을 그대로 쓴다.
 * (/videos 에는 data-reveal 타일이 없어 reveal·스포트라이트 효과는 동작상 차이가 없다.)
 */

interface VideoCtx {
  videos: VideoItem[];
  open: (index: number) => void;
}

export const JaVideoContext = createContext<VideoCtx>({ videos: [], open: () => {} });

export function JaVideoRoot({
  videos,
  className,
  children,
}: {
  videos: VideoItem[];
  className?: string;
  children: ReactNode;
}) {
  const [playing, setPlaying] = useState<number | null>(null);
  const open = useCallback((i: number) => setPlaying(i), []);
  const close = useCallback(() => setPlaying(null), []);

  return (
    <JaVideoContext.Provider value={{ videos, open }}>
      <div className={className}>{children}</div>
      {playing !== null && videos[playing] && <VideoModal video={videos[playing]} onClose={close} />}
    </JaVideoContext.Provider>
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
