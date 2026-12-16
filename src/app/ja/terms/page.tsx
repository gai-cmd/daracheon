import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { pageOpenGraph } from '@/lib/seo/og';
import JaLegalPage from './_components/JaLegalPage';
import { DEFAULT_TERMS_JA } from './_lib/legal';

// 일본어판은 정적 참고 번역(운영 pages blob 에 terms 저장본이 없어 기본 문서를 번역).
export const metadata: Metadata = {
  title: { absolute: '利用規約 | 大羅天「眞」沈香' },
  description:
    '株式会社 ZOEL LIFE（大羅天 ZOEL LIFE）が運営する zoellife.com の利用規約です。サービスの利用条件、利用者の義務、会社の義務、免責事項などをご案内します。',
  alternates: withHreflang('https://zoellife.com/ja/terms'),
  openGraph: {
    ...pageOpenGraph({
      path: '/ja/terms',
      title: '利用規約 | 大羅天 ZOEL LIFE',
      description: '株式会社 ZOEL LIFE（大羅天 ZOEL LIFE）が運営する zoellife.com の利用規約。',
    }),
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
  },
};

export default function JaTermsPage() {
  return (
    <JaLegalPage
      kicker="Terms of Service"
      title="利用規約"
      effectiveDate={DEFAULT_TERMS_JA.effectiveDate}
      content={DEFAULT_TERMS_JA.content}
    />
  );
}
