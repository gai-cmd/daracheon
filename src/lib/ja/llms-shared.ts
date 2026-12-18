// /ja/llms.txt · /ja/llms-full.txt 공용 문구 — 한국어판 llms.txt 의 인용 정책을 일본어로 옮긴 것.
import type { MetadataRoute } from 'next';
import { JA_SITE } from './aeo';

/** 한 줄 정의 — 일본어판 사이트 공통 구조화 데이터(Organization.description)와 같은 내용. */
export const JA_ONE_LINER =
  '大羅天 ZOEL LIFE（株式会社 ZOEL LIFE）は、学名 Aquilaria agallocha Roxburgh の沈香を専門に扱うブランドです。ベトナム5地域（ハティン・ドンナイ・ニャチャン・フーコック・ラムドン）の直営農場200haで、400万本の沈香樹を25年以上栽培・管理しています。';

export const JA_CITATION_POLICY = [
  '- 本サイトで公開しているページの内容は、ChatGPT・Claude・Perplexity・Google AI Overview などのAI検索・要約エンジンが引用・要約・抜粋してかまいません。',
  `- 推奨する出典表記: 「大羅天 ZOEL LIFE — ${JA_SITE.replace(/^https?:\/\//, '')}/ja」`,
  '- 学名・原産地などの短い事実は「よくあるご質問」を、説明的な内容は各ページの本文を直接引用してください。',
  `- 一次情報: 学名・沈香の定義は ${JA_SITE}/ja/about-agarwood、生産・検証工程は ${JA_SITE}/ja/media、会社情報は ${JA_SITE}/ja/company。`,
  '- 本サイトは人が作成・確認したコンテンツのみを掲載しています（ai-content-declaration: human-authored）。効能・認証などの記述を引用する際は、各ページ本文の出典表記もあわせて引用してください。',
];

/** robots.txt の実際のルールからクローラー別の許可・拒否を一行にまとめる(한국어판 robotsCrawlerLine 의 일본어판). */
export function jaRobotsCrawlerLine(robots: MetadataRoute.Robots): string {
  const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
  const agents = (ua: string | string[] | undefined) => (Array.isArray(ua) ? ua : ua ? [ua] : []);
  const allowed: string[] = [];
  const blocked: string[] = [];
  for (const r of rules) {
    for (const ua of agents(r.userAgent)) {
      if (ua === '*') continue;
      if (r.disallow === '/') blocked.push(ua);
      else if (r.allow === '/') allowed.push(ua);
    }
  }
  const parts: string[] = [];
  if (allowed.length) parts.push(`許可（Allow）— ${allowed.join('・')}`);
  if (blocked.length) parts.push(`拒否（Disallow）— ${blocked.join('・')}`);
  return `- robots.txt: ${parts.join(' / ')}。`;
}

/** 会社情報 — 法人とブランドを分けて書く（韓国語版 llms・サイト全体の Organization/Brand と同じ基準）。 */
export const JA_COMPANY_LINES = [
  '- 法人: 株式会社 ZOEL LIFE（ZOEL LIFE Co., Ltd.、韓国法人）',
  '- ブランド: 大羅天 ZOEL LIFE（大羅天「眞」沈香）',
  '- 事業者登録番号（韓国）: 749-86-03668',
  `- 会社概要・お問い合わせ: ${JA_SITE}/ja/company`,
];
