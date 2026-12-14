import type { Metadata } from 'next';
import { readDataUncached } from '@/lib/db';
import { readJaSingle, readJaList } from '@/lib/ja/data';
import { jaHref } from '@/lib/ja/href';
import JsonLd from '@/components/ui/JsonLd';
import { imageObject } from '@/lib/seo/image';
import { buildVideoObjects, type VideoCandidate } from '@/lib/seo/video';
import MediaPageClient, { type FarmStoryData, type SceneSection } from './_components/MediaPageClient';
import TopicLinks, { type TopicLink } from '@/components/seo/TopicLinks';
import type { MediaItem } from './_components/MediaGallery';
import type { FieldPost } from './_components/FieldJournal';
import { SUBMISSIONS_FILE, type MediaSubmission } from '@/lib/media-submissions';
import { regionLabelJa } from './_lib/vn-region-ja';
import type { Farm } from '@/app/brand-story/page';

const SITE_URL = 'https://zoellife.com';

export const dynamic = 'force-dynamic';

const OG_IMAGE = 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/pages/hero/agarwood-farm-hatinh.jpg';

export const metadata: Metadata = {
  title: '沈香の動画・写真メディア — ベトナム5地域の直営農場の現場',
  description:
    'ベトナム5地域・200haに広がる大羅天直営沈香農場の動画・写真ギャラリー。苗木から採取・蒸留までの現場記録、沈香農場のドキュメンタリー、認証資料をご覧いただけます。',
  keywords: [
    '沈香 動画', '沈香 ドキュメンタリー', '沈香農場 動画', '沈香 写真',
    '大羅天 動画', 'ZOEL LIFE 動画',
    'ベトナム 沈香農場 動画', 'ハティン 沈香 動画',
    '沈香 メディア', '沈香 ギャラリー', '沈香 メディア掲載',
  ],
  alternates: { canonical: `${SITE_URL}/ja/media` },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/ja/media`,
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
    title: '沈香の動画・写真メディア — ベトナム5地域の直営農場の現場',
    description: 'ベトナム5地域・200haの直営沈香農場の動画・写真ギャラリー。苗木から採取・蒸留までの現場記録。',
    images: [{
      url: OG_IMAGE,
      alt: '大羅天沈香メディア — ベトナム5地域の直営農場の動画・写真ギャラリー',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '沈香の動画・写真メディア — ベトナム5地域の直営農場の現場',
    description: '大羅天直営沈香農場の動画・写真ギャラリー。',
    images: [OG_IMAGE],
  },
};

// 하단 관련 링크 — 라벨·설명은 허브 페이지들이 쓰는 카드 문구.
const RELATED_LINKS: TopicLink[] = [
  { href: jaHref('/vietnam-agarwood'), label: 'ベトナムの沈香', desc: '古文献が記した沈香の主産地と、5か所の直営農場' },
  { href: jaHref('/brand-story'), label: 'ブランドストーリー', desc: '20年の原則と生産工程、認証' },
];

/** /ja/media 페이지의 영상·사진을 JSON-LD 로 직렬화 (원본 /media 와 같은 구성). */
function buildMediaJsonLd(media: MediaItem[], videoCandidates: VideoCandidate[]) {
  const photos = media.filter((m) => m.type === 'photo');
  const videoObjects = buildVideoObjects(videoCandidates, SITE_URL);

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/ja/media#page`,
      name: '沈香の動画・写真メディア',
      url: `${SITE_URL}/ja/media`,
      inLanguage: 'ja-JP',
      description: 'ベトナム5地域・200haの直営農場の動画・写真ギャラリー。',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#brand` },
    },
    ...(videoObjects.length > 0
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            '@id': `${SITE_URL}/ja/media#videos`,
            name: '沈香農場の動画',
            itemListElement: videoObjects.map((item, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item,
            })),
          },
        ]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'ImageGallery',
      '@id': `${SITE_URL}/ja/media#photos`,
      name: '沈香農場の写真',
      inLanguage: 'ja-JP',
      // contentUrl 없는 ImageObject 는 무효 — 이미지 없는 항목은 갤러리에서 제외.
      image: photos
        .filter((p): p is typeof p & { image: string } => Boolean(p.image))
        .map((p) =>
        imageObject({
          url: p.image,
          name: p.title,
          caption: p.title,
          datePublished: p.date,
          creditText: p.source ?? undefined,
        })
      ),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
        { '@type': 'ListItem', position: 2, name: 'メディア', item: `${SITE_URL}/ja/media` },
      ],
    },
  ];
}

// ── process 기본값 (pages.json 없을 때 fallback) — 원본 /media 의 기본값을 번역. 이미지 URL 은 원본 그대로. ──

const DEFAULT_HERO: FarmStoryData['hero'] = {
  kicker: '沈香農場ストーリー · Farm Story',
  titleLine1: 'ベトナム5か所の農場、',
  titleEmphasis: '200ヘクタールと25年の歳月',
  latLabel: 'Lat 18° N · Ha Tinh, Vietnam',
  lede: 'ホーチミンから北へ500km、ベトナム中部のハティン（Ha Tinh）。年間平均湿度84%、標高300〜600mの亜熱帯の森。沈香樹がもっとも深い樹脂をつくる、唯一無二の気候です。大羅天（タラチョン）はこの地で25年にわたり直営農場を運営しています。',
  heroImage:
    'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/vn/site-showroom-1778043495627.jpg',
};

const DEFAULT_SCENE_SECTION: SceneSection = {
  num: '01',
  tag: 'THE FIELD',
  title: '大羅天沈香の現場',
  subtitle: 'ハティン、ニャチャン、ラムドン、ドンナイ、フーコックの200haに400万本',
  body: 'ベトナムの5大主要産地に広がる約200ヘクタールの大羅天直営沈香農場は、「本物の沈香」が生まれる中心地です。約400万本の沈香樹が育つこの場所は、単なる栽培地を超え、生命と時間がつくり出す価値の源です。\n\nハティン、ニャチャン、ラムドン、ドンナイ、フーコックなど、ベトナムを代表する沈香産地に築かれた大羅天の大規模農場は、徹底した管理と体系的なシステムのもとで運営されています。\n\nここで育つすべてのアガロチャ（Agallocha）沈香樹には個別の固有番号が付けられ、生育履歴の全体が精密に管理されています。さらに特許を取得した樹脂誘導技術によって、最上の品質を実現しています。\n\nまた、生産から加工、出荷までの全工程を透明に公開し、CITES国際認証、有機（Organic）、HACCP品質認証、ベトナム政府のOCOP品質保証など、さまざまな国際認証・公的認証と特許を通じて、大羅天「眞」沈香の価値を客観的に証明しています。',
  images: [
    'https://lh3.googleusercontent.com/d/13tVS4hk6RF6BbMEddB0TcWsCP2RF_Zrc=w1280',
    'https://lh3.googleusercontent.com/d/1Cb_a1JSUJe5RHgSPs6vjyn1Mr3G_rlQ0=w1280',
    'https://lh3.googleusercontent.com/d/1jF9DcPGhLe1-lsMDYX8ntkwyrTioAeCH=w1280',
    'https://lh3.googleusercontent.com/d/17EiU_mn7SNlRR6h1GPfdJygQNCQc2DQj=w1280',
    'https://lh3.googleusercontent.com/d/1rCIMO6zfTHjLokXBU6-bOCm4C7k1ODlL=w1280',
    'https://lh3.googleusercontent.com/d/1OPsfkpIen9VDFUBgnsyfMYA-EM-yHb-Z=w1280',
    'https://lh3.googleusercontent.com/d/1CKYOtnu0fETBnp9nUQnsBSxqE8QxKh4u=w1280',
    'https://lh3.googleusercontent.com/d/1W8szQeZMqdeeaLXhw0P51RrFQ5Ks4bjh=w1280',
  ],
  extras: [
    {
      image:
        'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/farms/scene-extras/01-phuquoc-old-growth.jpg',
      alt: 'フーコック農場の樹齢100年を超える沈香の古木',
      body: 'フーコック農場の樹齢100年を超える沈香の古木は、長い歳月をかけて自然の中でゆっくりと樹脂が蓄積されて生まれた、貴重な資源です。歳月の痕跡が深く刻まれているぶん、沈香の密度と香りの深みに優れ、希少性も高いことから、価値の高い沈香木として評価されています。',
    },
    {
      image:
        'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/farms/scene-extras/02-hatinh-resin-ant.jpg',
      alt: 'ハティン農場で樹脂誘導5年目の沈香樹 — アリの巣が形成された様子',
      body: 'ハティン農場で5年間樹脂誘導を続けてきた沈香樹で、作業部位には現在アリの巣ができています。使用している樹脂誘導剤は天然成分をベースにしているため、アリも棲める環境です。沈香樹はアリの活動によって絶えず自然のストレスを受けている状態にあります。こうした条件は樹脂の生成と蓄積をいっそう促す環境と評価されており、将来、樹脂含有量の高い優れた品質の沈香へ育つことが期待される沈香樹です。',
    },
  ],
};

const DEFAULT_CHAPTERS: FarmStoryData['chapters'] = [
  {
    num: '02',
    tag: 'Location',
    title: '北緯18° — 沈香が育つ最北の気候帯',
    body: 'アクイラリア・アガロチャ（Aquilaria agallocha Roxburgh）は、北緯10°〜22°の亜熱帯の森でのみ天然の樹脂をつくります。ベトナム・ハティンはその中でも年間平均降水量2,400mm、霧の日が年180日と、樹脂がもっとも深く沈着する微気候を備えた、世界最北端の沈香産地です。',
    imageSrc: 'https://lh3.googleusercontent.com/d/1xedUAtI2JRIwwjyLKmHRV_laaOApjEbf=w1280',
    imageAlt: 'ベトナム・ハティン（Ha Tinh）直営農場',
    imageCaption: 'ハティン · Ha Tinh · 直営農場',
  },
  {
    num: '03',
    tag: 'Scale',
    title: '直営200ha · 約400万本',
    body: '農場はCITES（絶滅のおそれのある野生動植物の種の国際取引に関する条約）番号VN-2008-AAR-003で登録された公式の植林地です。平均樹齢18年以上の成木400万本が自然沈着の環境で育っており、収穫は毎年平均180本に限っています。',
    stats: [
      { value: '200', label: 'ha' },
      { value: '4M', label: 'trees' },
    ],
    imageSrc: 'https://lh3.googleusercontent.com/d/1t02AQvPDeUsqjOv-NcUpwiDWrXwZ6mgA=w1280',
    imageAlt: 'ドンナイ（Dong Nai）戦略栽培拠点',
    imageCaption: 'ドンナイ · Dong Nai · 戦略栽培拠点',
  },
  {
    num: '04',
    tag: 'Partnership',
    title: '地域コミュニティとの25年',
    body: '農場の管理は、ハティン地域の62世帯の現地パートナー家族が担っています。25年間ともに働いてきた彼らには、ベトナム現地で最高水準の医療・教育の福利厚生を提供しています。「本物の沈香は、人と自然がともに健やかであるときにだけ生まれます」',
    stats: [{ value: '62', label: 'families' }],
    imageSrc: 'https://lh3.googleusercontent.com/d/1pCKsRdo3kix6XDUeFgdYHHomS3UJkLDX=w1280',
    imageAlt: 'ニャチャン（Nha Trang）高品質原料の産地',
    imageCaption: 'ニャチャン · Nha Trang · 高品質原料の産地',
  },
  {
    num: '05',
    tag: 'Verification',
    title: '4段階の原産地検証',
    body: 'GPS座標で一本一本の位置を記録し、収穫時には樹木IDと樹脂含有量をデータベースに入力します。ベトナム農業省の検査証を取得したうえで、韓国食品医薬品安全処（MFDS）の輸入通関時にもう一度検証します。製品のLot番号から、これらすべての履歴を誰でも照会できます。',
    stats: [{ value: '4', label: 'steps' }],
    imageSrc: 'https://res.cloudinary.com/ddsu7fl1o/image/upload/v1765437829/agarwood/27_ch1.png',
    imageAlt: 'ラムドン（Lam Dong）高地特化農場',
    imageCaption: 'ラムドン · Lam Dong · 高地特化農場',
  },
];

const DEFAULT_PROCESS_VIDEOS: FarmStoryData['processVideos'] = {
  num: '06',
  tag: 'Videos',
  title: '生産工程 — 農場の現場',
  body: 'ベトナム5地域の直営農場で、植樹から25年の自然熟成まで。Aquilaria agallocha Roxburghの一日を映像で公開します。',
  items: [
    { src: '/uploads/media/farm-video-01.mp4', title: 'ハティン省の大規模栽培地をドローン撮影' },
    { src: '/uploads/media/farm-video-02.mp4', title: '沈香樹の植樹・灌水の日課' },
    { src: '/uploads/media/farm-video-03.mp4', title: 'ドンナイ省の戦略栽培拠点' },
    { src: '/uploads/media/farm-video-04.mp4', title: 'ニャチャンの高品質原料産地' },
    { src: '/uploads/media/farm-video-05.mp4', title: 'フーコックの海洋性気候の栽培地' },
  ],
};

const DEFAULT_CERTIFICATIONS: FarmStoryData['certifications'] = {
  num: '07',
  tag: 'Certifications',
  title: '信頼の証 — 世界が認める品質',
  body: 'CITES栽培施設の登録から、TSL ISO/IEC 17025:2017の安全性試験、重金属8種すべて不検出まで。大羅天のすべての製品は、Lot番号で履歴を照会できます。',
  sections: [
    { title: '国際取引・技術特許', items: ['CITES IIA-DNI-007', '樹脂誘導特許 #12835'] },
    { title: '品質保証', items: ['Organic', 'HACCP', 'OCOP', '2025 アジア10大ブランド'] },
    { title: '安全性試験', items: ['TSL ISO/IEC 17025:2017', '重金属8種すべて不検出'] },
  ],
  images: [
    '/uploads/misc/kfda-doc-1.jpg',
    '/uploads/misc/kfda-doc-2.jpg',
    '/uploads/misc/kfda-doc-3.jpg',
    '/uploads/misc/kfda-doc-4.jpg',
  ],
};

const DEFAULT_MEDIA: MediaItem[] = [
  {
    id: 'v-default-1',
    type: 'video',
    title: '大羅天沈香 — 有機栽培 · ベトナム政府認証の現場｜문경수（ムン・ギョンス）代表',
    source: '大羅天公式',
    date: '2024-10-01',
    image: 'https://img.youtube.com/vi/LwKK8t6AyQA/hqdefault.jpg',
    excerpt: '何かと話題が多く偽物も多いベトナム沈香。有機栽培でベトナム政府のHACCP・有機・OCOP認証品を生産しています。ハティン省直営農場23年の記録。',
    url: 'https://www.youtube.com/watch?v=LwKK8t6AyQA',
  },
  {
    id: 'v-default-2',
    type: 'video',
    title: '大羅天沈香・沈香丹 — ベトナム現地での加工全工程（NTV放送）',
    source: 'NTV Việt Nam',
    date: '2024-10-08',
    image: 'https://img.youtube.com/vi/Wj9X0XYlbrw/hqdefault.jpg',
    excerpt: 'ベトナムの現地放送局NTVとともに、大羅天沈香丹（チンヒャンダン）の製造工程を完全公開。原木の収穫から最終製品まで。',
    url: 'https://www.youtube.com/watch?v=Wj9X0XYlbrw',
  },
  {
    id: 'v-default-3',
    type: 'video',
    title: 'ベトナム現地の沈香加工の現場 — 原木から製品までの全工程',
    source: '薬草放送',
    date: '2023-09-19',
    image: 'https://img.youtube.com/vi/U_UTerP2C84/hqdefault.jpg',
    excerpt: '貴重なベトナム沈香の加工現場の映像。原木の収穫・粉砕・抽出まで、現場をそのまま収めました。',
    url: 'https://www.youtube.com/watch?v=U_UTerP2C84',
  },
  {
    id: 'v-default-4',
    type: 'video',
    title: 'ハティン省 · 沈香を生む樹木の現場確認 — Aquilaria agallocha',
    source: 'Vietnam Agarwood',
    date: '2023-06-01',
    image: 'https://img.youtube.com/vi/kpj5UIW9wTc/hqdefault.jpg',
    excerpt: 'ベトナム・ハティン省で、Aquilaria agallochaの沈香を生む樹木を直接確認する現場映像。',
    url: 'https://www.youtube.com/watch?v=kpj5UIW9wTc',
  },
  {
    id: 'v-default-5',
    type: 'video',
    title: 'ベトナムの沈香採取の現場 — 不思議な沈香樹を直接撮影',
    source: '薬草放送',
    date: '2023-09-19',
    image: 'https://img.youtube.com/vi/D13PLn15lH0/hqdefault.jpg',
    excerpt: 'ベトナム現地の沈香採取の現場で、不思議な沈香樹を間近に確認。沈香の原産地の風景です。',
    url: 'https://www.youtube.com/watch?v=D13PLn15lH0',
  },
  {
    id: 'v-default-6',
    type: 'video',
    title: 'ドンナイ · 有機沈香農場とオイル蒸留の工程',
    source: 'Organic Agarwood Vietnam',
    date: '2016-06-05',
    image: 'https://img.youtube.com/vi/j3gi0iTAjGY/hqdefault.jpg',
    excerpt: 'ベトナム・ドンナイの有機沈香農場の訪問と、オイル蒸留の全工程を収めた映像。',
    url: 'https://www.youtube.com/watch?v=j3gi0iTAjGY',
  },
  {
    id: 'p-default-1',
    type: 'photo',
    title: 'ハティン · Ha Tinh 直営農場',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://lh3.googleusercontent.com/d/1xedUAtI2JRIwwjyLKmHRV_laaOApjEbf=w1280',
  },
  {
    id: 'p-default-2',
    type: 'photo',
    title: 'ドンナイ · Dong Nai 戦略栽培拠点',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://lh3.googleusercontent.com/d/1t02AQvPDeUsqjOv-NcUpwiDWrXwZ6mgA=w1280',
  },
  {
    id: 'p-default-3',
    type: 'photo',
    title: 'ニャチャン · Nha Trang 高品質原料の産地',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://lh3.googleusercontent.com/d/1pCKsRdo3kix6XDUeFgdYHHomS3UJkLDX=w1280',
  },
  {
    id: 'p-default-4',
    type: 'photo',
    title: 'フーコック · Phu Quoc 海洋性気候の栽培地',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://xpklzng0qyaecv6i.public.blob.vercel-storage.com/uploads/migrated/1G7-mche4RToYvtfBkHyLZt_qVxJJtIAs.jpg',
  },
  {
    id: 'p-default-5',
    type: 'photo',
    title: 'ラムドン · Lam Dong 高地特化農場',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://res.cloudinary.com/ddsu7fl1o/image/upload/v1765437829/agarwood/27_ch1.png',
  },
  {
    id: 'p-default-6',
    type: 'photo',
    title: '農場の全景と樹木ごとの追跡番号',
    source: '大羅天公式',
    date: '2026-04-11',
    image: 'https://lh3.googleusercontent.com/d/13tVS4hk6RF6BbMEddB0TcWsCP2RF_Zrc=w1280',
  },
];

// DB에서 읽는 process 데이터의 타입 (내부 사용)
interface RawProcessData {
  hero?: FarmStoryData['hero'];
  sceneSection?: SceneSection;
  chapters?: FarmStoryData['chapters'];
  productionVideos?: FarmStoryData['processVideos'];
  certifications?: FarmStoryData['certifications'];
}

export default async function MediaPage() {
  const [pagesData, dbMedia, submissions] = await Promise.all([
    readJaSingle<{ process?: RawProcessData; brandStory?: { farms?: Farm[] } }>('pages'),
    readJaList<MediaItem>('media'),
    // 현장 소식: 승인된 제출은 일본어판 데이터가 없어 원본을 캐시 우회로 읽는다(제목·메모는 원문 그대로).
    readDataUncached<MediaSubmission>(SUBMISSIONS_FILE),
  ]);

  // 승인(approved) 제출 = 현장 소식 게시글. 최신(게시일/제출일) 순.
  // 공개 안전 형태로만 매핑 — partnerAccountId 등 내부 필드 제외.
  const fieldPosts: FieldPost[] = submissions
    .filter((s) => s.status === 'approved')
    .sort((a, b) =>
      (b.reviewedAt ?? b.submittedAt ?? '').localeCompare(a.reviewedAt ?? a.submittedAt ?? '')
    )
    .map((s) => ({
      id: s.id,
      title: s.title,
      ...(s.note ? { note: s.note } : {}),
      files: s.files.map((f) => ({ url: f.url, type: f.type })),
      date: (s.capturedAt ?? s.submittedAt ?? '').slice(0, 16),
      // 정확 GPS 좌표는 공개하지 않고, 대략 지역명만 노출(농장 위치 보호 + 현장 진정성).
      ...(s.location ? { region: regionLabelJa(s.location.lat, s.location.lng) } : {}),
      ...(s.weather
        ? { weather: { tempC: s.weather.tempC, text: s.weather.text, humidity: s.weather.humidity } }
        : {}),
    }));

  const process = pagesData?.process;
  const farms: Farm[] = pagesData?.brandStory?.farms ?? [];
  const rawVideos = process?.productionVideos;
  const farmStory: FarmStoryData = {
    hero: { ...DEFAULT_HERO, ...(process?.hero ?? {}) },
    sceneSection: process?.sceneSection ?? DEFAULT_SCENE_SECTION,
    chapters: process?.chapters?.length ? process.chapters : DEFAULT_CHAPTERS,
    // DB 항목은 src(URL) 또는 id(Google Drive 파일 ID) 둘 중 하나로 저장될 수 있다.
    // id 만 있으면 Drive preview 임베드 URL 로 변환해 src 를 채운다.
    processVideos: rawVideos
      ? {
          ...rawVideos,
          items: (rawVideos.items ?? []).map((item) => {
            const it = item as { src?: string; id?: string; title?: string; thumbnail?: string; date?: string };
            const src = it.src
              ? it.src
              : it.id
                ? `https://drive.google.com/file/d/${it.id}/preview`
                : '';
            return { src, title: it.title ?? '', thumbnail: it.thumbnail, date: it.date };
          }),
        }
      : DEFAULT_PROCESS_VIDEOS,
    certifications: process?.certifications ?? DEFAULT_CERTIFICATIONS,
  };

  const allMedia = dbMedia.length > 0 ? dbMedia : DEFAULT_MEDIA;

  // 갤러리 영상 = (DB 미디어 영상) + (processVideos: pages.json 의 productionVideos.items). URL/id 기준 dedup.
  const productionVideoItems: MediaItem[] = farmStory.processVideos.items
    .filter((v) => v.src)
    .map((v, i) => {
      const item = v as { src: string; title: string; thumbnail?: string; date?: string };
      return {
        id: `pv-${i}-${item.src}`,
        type: 'video' as const,
        title: item.title,
        source: '大羅天公式',
        // 영상 메타데이터(ffprobe creation_time)에서 추출한 실제 촬영일을 사용. 없으면 업로드일.
        date: item.date ?? '2026-04-11',
        image: item.thumbnail,
        url: item.src,
      };
    });

  const dbVideos = allMedia.filter((m) => m.type === 'video');
  const seenUrls = new Set<string>();
  const galleryVideos: MediaItem[] = [];
  for (const v of [...dbVideos, ...productionVideoItems]) {
    const key = v.url ?? v.id;
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    galleryVideos.push(v);
  }

  const gallery = {
    videos: galleryVideos,
    photos: allMedia.filter((m) => m.type === 'photo'),
  };

  // 구조화 데이터용 영상 후보 — 데이터에 실제 저장된 date 만 넘긴다.
  const videoCandidates: VideoCandidate[] = [
    ...dbVideos.map((v) => ({
      title: v.title,
      url: v.url,
      thumbnail: v.image,
      date: v.date,
      description: v.excerpt,
    })),
    ...farmStory.processVideos.items.map((v) => {
      const it = v as { src: string; title: string; thumbnail?: string; date?: string };
      return { title: it.title, url: it.src, thumbnail: it.thumbnail, date: it.date };
    }),
  ].filter((v, i, arr) => !v.url || arr.findIndex((o) => o.url === v.url) === i);

  const mediaJsonLd = buildMediaJsonLd(allMedia, videoCandidates);

  return (
    <>
      {mediaJsonLd.map((d, i) => (
        <JsonLd key={i} data={d} />
      ))}
      <MediaPageClient farmStory={farmStory} gallery={gallery} farms={farms} fieldPosts={fieldPosts} />
      <TopicLinks title="あわせて読みたい沈香のお話" links={RELATED_LINKS} />
    </>
  );
}
