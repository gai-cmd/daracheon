'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import ClickStat from '@/components/analytics/ClickStat';
import { NAVER_LIVE_URL } from '@/lib/naver-live';
import { PROMO_CHAPTERS_JA, PROMO_VIDEO_JA, type PromoScene } from '../_lib/promo-ja';
import styles from '@/app/naver-live/PromoFilm.module.css';

// WebKit 은 word-break: keep-all 에서 닫는 괄호 앞도 줄바꿈 자리로 본다 ("Roxb." / ")").
// 괄호로 끝나는 단어를 통째로 줄바꿈 금지로 묶는다.
function keepClosingParen(text: string) {
  return text.split(/(\S+[)）])/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// SPEC-20261216-thumb-clicks: stable GA4 content_id per scene (file name without extension).
const sceneId = (src: string) => `ja:naver-live:scene:${(src.split('/').pop() ?? src).replace(/\.[a-z0-9]+$/i, '')}`;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function PromoFilm() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState<string | null>(null);

  const seek = (scene: PromoScene) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = scene.at;
    setActive(scene.src);
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
    void v.play().catch(() => {
      /* autoplay 차단 시 위치만 옮겨 둔다 */
    });
  };

  return (
    <section className={styles.film} aria-labelledby="film-title">
      <p className={styles.kicker}>PROMOTION FILM</p>
      <h2 id="film-title" className={styles.title}>
        ひと粒に込めるまで
      </h2>
      <p className={styles.lede}>
        ライブでご紹介する大羅天「眞」沈香オイルの原料が農場で育ち、カプセルに封入されるまでを90秒の映像に収めました。
      </p>

      <div className={styles.player}>
        <video
          ref={videoRef}
          data-track-id="ja:naver-live:film"
          className={styles.video}
          src={PROMO_VIDEO_JA.src}
          poster={PROMO_VIDEO_JA.poster}
          controls
          playsInline
          preload="metadata"
        />
      </div>

      <ol className={styles.chapters}>
        {PROMO_CHAPTERS_JA.map((c, i) => (
          <li key={c.title} className={styles.chapter}>
            <div className={styles.chapterHead}>
              <span className={styles.chapterNo}>{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className={styles.chapterTitle}>{c.title}</h3>
                <p className={styles.chapterDesc}>{keepClosingParen(c.desc)}</p>
              </div>
            </div>
            <div className={styles.scenes} data-count={c.scenes.length}>
              {c.scenes.map((s, j) => (
                <button
                  key={s.src}
                  type="button"
                  className={`${styles.scene} ${active === s.src ? styles.sceneActive : ''}`}
                  onClick={() => seek(s)}
                  data-track-id={sceneId(s.src)}
                  aria-label={`「${s.caption}」の場面から再生（${mmss(s.at)}）`}
                >
                  <span className={styles.thumb}>
                    <Image
                      src={s.src}
                      alt={s.caption}
                      fill
                      sizes={`(max-width: 720px) ${c.scenes.length === 3 && j === 0 ? 100 : 50}vw, (max-width: 900px) 33vw, 400px`}
                      className={styles.img}
                    />
                    <span className={styles.time}>▶ {mmss(s.at)}</span>
                  </span>
                  <span className={styles.caption}>{s.caption}</span>
                  <ClickStat id={sceneId(s.src)} />
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className={styles.closing}>
        <p className={styles.closingText}>映像でご紹介した内容について、ライブ配信中に直接ご質問いただけます。</p>
        <a className={styles.cta} href={NAVER_LIVE_URL} target="_blank" rel="noopener noreferrer">
          NAVERで通知を受け取る
        </a>
      </div>
    </section>
  );
}
