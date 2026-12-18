import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import JsonLd from '@/components/ui/JsonLd';
import styles from '@/app/naver-live/page.module.css';
import { NAVER_LIVE_SESSIONS_JA, NAVER_LIVE_URL, formatSessionKstJa } from './_lib/naver-live-ja';
import { PROMO_VIDEO_JA } from './_lib/promo-ja';
import LiveStatus from './_components/LiveStatus';
import PromoFilm from './_components/PromoFilm';

const SITE_URL = 'https://zoellife.com';
const DESCRIPTION =
  '大羅天沈香のNAVERショッピングライブ（韓国NAVERのライブコマース）定期放送の番組表です。毎回19時（韓国時間）、NAVERショッピングライブでお会いしましょう。';

export const metadata: Metadata = {
  title: 'NAVERショッピングライブ',
  description: DESCRIPTION,
  alternates: withHreflang(`${SITE_URL}/ja/naver-live`),
  openGraph: {
    locale: 'ja_JP',
    type: 'website',
    url: `${SITE_URL}/ja/naver-live`,
    siteName: '大羅天 ZOEL LIFE',
    title: 'NAVERショッピングライブ | 大羅天沈香',
    description: DESCRIPTION,
    images: ['/opengraph-image.jpg'],
  },
};

export default function NaverLivePage() {
  const events = NAVER_LIVE_SESSIONS_JA.map((s) => ({
    '@type': 'Event',
    name: `大羅天 NAVERショッピングライブ 第${s.round}回`,
    inLanguage: 'ko-KR',
    startDate: s.startAt,
    endDate: s.endAt,
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: { '@type': 'VirtualLocation', url: NAVER_LIVE_URL },
    organizer: { '@id': `${SITE_URL}/#organization` },
  }));

  const video = {
    '@type': 'VideoObject',
    name: PROMO_VIDEO_JA.title,
    description: PROMO_VIDEO_JA.description,
    inLanguage: 'ko-KR',
    thumbnailUrl: `${SITE_URL}${PROMO_VIDEO_JA.poster}`,
    contentUrl: `${SITE_URL}${PROMO_VIDEO_JA.src}`,
    uploadDate: `${PROMO_VIDEO_JA.uploadDate}T00:00:00+09:00`,
    duration: `PT${PROMO_VIDEO_JA.durationSec}S`,
    publisher: { '@id': `${SITE_URL}/#organization` },
  };

  return (
    <div className={styles.page}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [...events, video] }} />

      <section className={styles.hero}>
        <p className={styles.kicker}>NAVER SHOPPING LIVE</p>
        <h1 className={styles.title}>
          大羅天の沈香に、<em>ライブで出会う</em>
        </h1>
        <p className={styles.lede}>
          大羅天（タラチョン）が、NAVERショッピングライブ（韓国NAVERのライブコマース）で定期放送を始めます。
          <br />
          放送時間に合わせてご参加いただくと、リアルタイムで質問しながらライブ限定の特典をお受け取りいただけます。
        </p>
        <LiveStatus />
      </section>

      <PromoFilm />

      <section className={styles.schedule} aria-labelledby="schedule-title">
        <h2 id="schedule-title" className={styles.sectionTitle}>
          放送スケジュール
        </h2>
        <ol className={styles.list}>
          {NAVER_LIVE_SESSIONS_JA.map((s) => (
            <li key={s.round} className={styles.item}>
              <span className={styles.round}>第{s.round}回</span>
              <span className={styles.when}>{formatSessionKstJa(s)}</span>
              <span className={styles.topic}>{s.topic ?? 'テーマは後日公開'}</span>
            </li>
          ))}
        </ol>
        <p className={styles.note}>
          放送日時はすべて韓国時間（KST）です。編成は都合により変更になる場合があり、変更時はこのページでお知らせします。
        </p>
      </section>
    </div>
  );
}
