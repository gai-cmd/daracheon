import { withHreflang } from '@/lib/ja/alternates';
import type { Metadata } from 'next';
import { pageOpenGraph } from '@/lib/seo/og';
import JaLegalPage from '../terms/_components/JaLegalPage';
import { DEFAULT_PRIVACY_JA } from '../terms/_lib/legal';

// 일본어판은 정적 참고 번역(운영 pages blob 에 privacy 저장본이 없어 기본 문서를 번역).
export const metadata: Metadata = {
  title: { absolute: '個人情報保護方針 | 大羅天「眞」沈香' },
  description:
    '株式会社 ZOEL LIFE（大羅天 ZOEL LIFE）の個人情報保護方針です。zoellife.com 利用者の個人情報の収集・利用・保管・破棄についてご案内します。',
  alternates: withHreflang('https://zoellife.com/ja/privacy'),
  openGraph: {
    ...pageOpenGraph({
      path: '/ja/privacy',
      title: '個人情報保護方針 | 大羅天 ZOEL LIFE',
      description: '株式会社 ZOEL LIFE（大羅天 ZOEL LIFE）の個人情報保護方針。',
    }),
    siteName: '大羅天 ZOEL LIFE',
    locale: 'ja_JP',
  },
};

export default function JaPrivacyPage() {
  return (
    <JaLegalPage
      kicker="Privacy Policy"
      title="個人情報保護方針"
      effectiveDate={DEFAULT_PRIVACY_JA.effectiveDate}
      content={DEFAULT_PRIVACY_JA.content}
    />
  );
}
