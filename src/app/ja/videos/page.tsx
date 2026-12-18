import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { readSingleSafe } from '@/lib/db';
import { resolveHomeMain } from '@/lib/home-main';
import { collectOfficialVideos } from '@/lib/home-videos';
import { withJaVideoTitles } from '@/lib/ja/video-titles';
import { YOUTUBE_STORE, type YoutubeStore } from '@/lib/youtube-sync';
import { JaVideoRoot } from './_components/VideoRoot';
import VideoGrid from './_components/VideoGrid';

const SITE_URL = 'https://zoellife.com';
const TITLE = '大羅天 YouTube — 沈香の動画一覧';
const DESCRIPTION =
  '大羅天 ZOEL LIFE 公式YouTubeチャンネルの沈香の動画を、新しい順にまとめました。沈香ができるまで、本物と偽物の見分け方、沈香オイルの研究を動画でご覧いただけます。';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: withHreflang(`${SITE_URL}/ja/videos`),
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/ja/videos`,
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/opengraph-image.jpg'],
  },
};

export default async function VideosPage() {
  const [pagesData, ytStore] = await Promise.all([
    // homeMain(유튜브·인스타 채널 설정)은 일본어판 스냅샷(src/content/ja/pages.json)에 없고 번역할 문구도 없어
    // 원본을 그대로 읽는다. 유튜브 동기화 저장소도 원본 — 제목은 아래에서 일본어 제목표로 바꾼다.
    readSingleSafe<{ homeMain?: unknown }>('pages'),
    readSingleSafe<YoutubeStore>(YOUTUBE_STORE),
  ]);
  const official = collectOfficialVideos(resolveHomeMain(pagesData?.homeMain), ytStore?.videos);
  const { videoSources } = official;
  const videos = withJaVideoTitles(official.videos);

  return (
    <JaVideoRoot videos={videos} className="min-h-screen bg-[#0b0b0d] text-[#fdfbf7]">
      <section className="border-b border-[#3a3328] px-7 py-16 md:py-24 lg:px-16">
        <div className="mx-auto max-w-[1312px]">
          <p className="text-xs uppercase tracking-[0.3em] text-[#d4a853]">VIDEO</p>
          <h1 className="mt-3 text-3xl font-semibold md:text-5xl">大羅天 YouTube</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#fdfbf7]/70 md:text-base">
            大羅天（タラチョン）公式チャンネルに投稿された沈香の動画を、新しい順にまとめました。動画を選択すると、すぐに再生されます。
          </p>
        </div>
      </section>
      <section className="px-7 py-12 lg:px-16">
        <div className="mx-auto max-w-[1312px]">
          {videos.length > 0 ? (
            <VideoGrid sources={videoSources.map((s) => s.source)} />
          ) : (
            <p className="rounded-lg border border-[#3a3328] p-12 text-center text-[#fdfbf7]/60">
              まだ投稿された動画はありません。
            </p>
          )}
        </div>
      </section>
    </JaVideoRoot>
  );
}
