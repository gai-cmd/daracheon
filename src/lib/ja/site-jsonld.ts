import { imageObjectJa } from '@/app/ja/blog/_lib/blog-ja';

// 일본어판(/ja) 사이트 공통 구조화 데이터 — 루트 layout 의 한국어 siteJsonLd 를 대신한다.
// Organization·Brand 는 한국어판과 같은 @id(같은 실체)를 쓰고 이름·설명만 일본어로 둔다.
// WebSite 는 /ja 를 별도 노드로 선언한다(inLanguage ja-JP).
const SITE = 'https://zoellife.com';

export const JA_RSS_TITLE = '大羅天 ZOEL LIFE 沈香ものがたり';
export const JA_RSS_PATH = '/ja/rss.xml';

export const jaSiteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: '株式会社 ZOEL LIFE',
      legalName: '株式会社 ZOEL LIFE（ZOEL LIFE Co., Ltd.）',
      taxID: '749-86-03668',
      alternateName: ['大羅天 ZOEL LIFE', '大羅天', '大羅天（タラチョン）', 'ZOEL LIFE', 'Daeracheon', 'Đại La Thiên'],
      url: `${SITE}/ja`,
      brand: { '@id': `${SITE}/#brand` },
      logo: imageObjectJa({
        url: `${SITE}/images/ZOEL-LIFE-logo.png`,
        name: '大羅天 ZOEL LIFE ロゴ',
        caption: '大羅天 ZOEL LIFE のブランドロゴ',
      }),
      description:
        '学名 Aquilaria agallocha Roxburgh の沈香を専門に扱うブランド。ベトナム5地域（ハティン・ドンナイ・ニャチャン・フーコック・ラムドン）の直営農場200haで、400万本の沈香樹を25年以上栽培・管理しています。',
      knowsAbout: ['沈香', 'Agarwood', 'Aquilaria agallocha Roxburgh', '沈香の効能', '生薬', '天然香料', 'ベトナム沈香'],
      areaServed: ['KR', 'JP', 'VN'],
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'ポッコッ路36ギル30、1511号',
        addressLocality: '衿川区',
        addressRegion: 'ソウル特別市',
        addressCountry: 'KR',
      },
      sameAs: [
        'https://www.instagram.com/zoellife_official/',
        'https://www.youtube.com/@ZoelLife_official_00',
        'https://smartstore.naver.com/agarwooding',
        'https://map.naver.com/p/entry/place/1822003781',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        url: `${SITE}/ja/company#contact`,
        telephone: '+82-70-4140-4086',
        contactType: 'customer service',
        availableLanguage: ['Korean', 'Japanese', 'English'],
      },
    },
    {
      '@type': 'Brand',
      '@id': `${SITE}/#brand`,
      name: '大羅天「眞」沈香',
      alternateName: ['大羅天', '大羅天 ZOEL LIFE', 'ZOEL LIFE'],
      logo: `${SITE}/images/ZOEL-LIFE-logo.png`,
      slogan: 'Genuine Only · 本物の沈香だけ',
      description:
        'ベトナムの直営農場で25年以上育てた、学名が保証された正規品の沈香を扱う専門ブランド。Aquilaria agallocha Roxburgh。',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/ja#website`,
      url: `${SITE}/ja`,
      name: '大羅天 ZOEL LIFE',
      alternateName: '大羅天「眞」沈香',
      inLanguage: 'ja-JP',
      publisher: { '@id': `${SITE}/#organization` },
    },
  ],
};
