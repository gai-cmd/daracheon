import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import JsonLd from '@/components/ui/JsonLd';
import { SITE_URL } from '@/lib/seo/image';
import { pageOpenGraph } from '@/lib/seo/og';
import JaLegalPage from '../terms/_components/JaLegalPage';
import { IMAGE_LICENSE_CONTENT_JA, IMAGE_LICENSE_EFFECTIVE_DATE_JA } from './_lib/image-license';

const PAGE_URL = `${SITE_URL}/ja/image-license`;

export const metadata: Metadata = {
  title: { absolute: '画像のご利用について | 大羅天「眞」沈香' },
  description:
    'zoellife.com に掲載している写真・動画などの画像の著作権の帰属、利用条件、使用許可のお問い合わせ方法をご案内します。',
  alternates: withHreflang(PAGE_URL),
  openGraph: {
    ...pageOpenGraph({
      path: '/ja/image-license',
      title: '画像のご利用について | 大羅天 ZOEL LIFE',
      description: 'zoellife.com に掲載している写真・動画などの画像の著作権の帰属と利用条件のご案内。',
    }),
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
  },
};

export default function JaImageLicensePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${PAGE_URL}#webpage`,
    url: PAGE_URL,
    name: '画像のご利用について — 大羅天 ZOEL LIFE',
    description: 'zoellife.com の画像の著作権の帰属・利用条件・使用許可のお問い合わせ手順。',
    inLanguage: 'ja-JP',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': `${SITE_URL}/#organization` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${SITE_URL}/ja` },
        { '@type': 'ListItem', position: 2, name: '画像のご利用について', item: PAGE_URL },
      ],
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <JaLegalPage
        kicker="Image License"
        title="画像のご利用について"
        effectiveDate={IMAGE_LICENSE_EFFECTIVE_DATE_JA}
        content={IMAGE_LICENSE_CONTENT_JA}
      />
    </>
  );
}
