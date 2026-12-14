'use client';

import { useEffect, useState } from 'react';
import styles from '@/app/naver-live/page.module.css';
import {
  NAVER_LIVE_URL,
  currentOrNextSessionJa,
  formatSessionKstJa,
  sessionState,
} from '../_lib/naver-live-ja';

const pad = (n: number) => String(n).padStart(2, '0');

export default function LiveStatus() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (now === null) return <div className={styles.card} aria-busy="true" />;

  const s = currentOrNextSessionJa(now);
  if (!s) {
    return (
      <div className={styles.card}>
        <p className={styles.cardLabel}>放送のご案内</p>
        <p className={styles.cardTitle}>次回の放送は、決まり次第お知らせいたします。</p>
      </div>
    );
  }

  const state = sessionState(s, now);
  const diff = Math.max(0, Date.parse(s.startAt) - now);
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor(diff / 3_600_000) % 24;
  const m = Math.floor(diff / 60_000) % 60;
  const sec = Math.floor(diff / 1000) % 60;

  return (
    <div className={styles.card}>
      <p className={styles.cardLabel}>
        {state === 'live' ? <span className={styles.liveBadge}>● LIVE 放送中</span> : `次回の放送 · 第${s.round}回`}
        {s.round === 1 && state === 'upcoming' ? <span className={styles.firstBadge}>初回放送</span> : null}
      </p>
      <p className={styles.cardTitle}>{formatSessionKstJa(s)}</p>
      {s.topic ? <p className={styles.cardTopic}>{s.topic}</p> : null}
      {state === 'upcoming' ? (
        <p className={styles.countdown} aria-label="放送開始までの残り時間">
          {d > 0 ? <span>{d}日 </span> : null}
          {pad(h)}:{pad(m)}:{pad(sec)}
        </p>
      ) : null}
      <a className={styles.cta} href={NAVER_LIVE_URL} target="_blank" rel="noopener noreferrer">
        {state === 'live' ? 'NAVERで視聴する' : 'NAVERで通知を受け取る'}
      </a>
    </div>
  );
}
