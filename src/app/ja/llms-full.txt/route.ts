// 일본어판 AI 검색용 전문(/ja/llms-full.txt) — 한국어판 /llms-full.txt 의 일본어 독립판.
// 일본어 화면의 FAQ(홈·주제 허브·회사), 제품, 블로그 글 목록을 한 파일에 펼친다. 새 사실은 지어내지 않는다.
import robots from '@/app/robots';
import {
  HOME_FAQ_JA,
  JA_BRAND_NAME,
  JA_SITE,
  JA_TOPIC_HUBS,
  jaBlogCategoryList,
  jaCompanyFaq,
  jaPostTitle,
  jaProductPath,
  jaProductPriceAndStock,
  jaPublishedPosts,
  jaVisibleProducts,
} from '@/lib/ja/aeo';
import { jaRobotsCrawlerLine, JA_CITATION_POLICY, JA_COMPANY_LINES, JA_ONE_LINER } from '@/lib/ja/llms-shared';

export const dynamic = 'force-static';

export function GET() {
  const O: string[] = [];
  O.push(`# ${JA_BRAND_NAME} — 全文版（AI検索・要約向け）`);
  O.push('');
  O.push('> AI検索エンジンが一度のリクエストで日本語版サイト（/ja）の主な情報を集められるようにまとめた全文テキストです。');
  O.push(`> 日本語版サイト: ${JA_SITE}/ja ／ 概要版: ${JA_SITE}/ja/llms.txt`);
  O.push('');
  O.push('---');
  O.push('');

  O.push('## 1. 概要');
  O.push(JA_ONE_LINER);
  O.push('');

  O.push('## 2. 会社情報');
  for (const line of JA_COMPANY_LINES) O.push(line);
  O.push('');

  O.push('## 3. 製品');
  for (const p of jaVisibleProducts()) {
    O.push(`### ${p.name}`);
    O.push(`- 価格・在庫: ${jaProductPriceAndStock(p)}（韓国ウォン表示）`);
    if (p.shortDescription) O.push(`- 概要: ${p.shortDescription}`);
    O.push(`- URL: ${JA_SITE}${jaProductPath(p)}`);
    O.push('');
  }

  O.push('## 4. よくあるご質問');
  O.push('');
  for (const f of HOME_FAQ_JA) {
    O.push(`### Q. ${f.q}`);
    O.push(`A. ${f.a}`);
    O.push('');
  }

  O.push('## 5. テーマ別ガイド');
  O.push('');
  for (const h of JA_TOPIC_HUBS) {
    O.push(`### ${h.headline}`);
    O.push(`URL: ${JA_SITE}/ja${h.path}`);
    O.push('');
    O.push(h.lede);
    O.push('');
    if (h.faq.length) {
      O.push(`#### ${h.faqTitle}`);
      for (const f of h.faq) {
        O.push(`- **Q. ${f.q}**`);
        O.push(`  A. ${f.a}`);
      }
      O.push('');
    }
  }

  const companyFaq = jaCompanyFaq();
  if (companyFaq.length) {
    O.push('## 6. 会社概要ページのよくあるご質問');
    O.push(`出典: ${JA_SITE}/ja/company`);
    O.push('');
    for (const f of companyFaq) {
      O.push(`### Q. ${f.q}`);
      O.push(`A. ${f.a}`);
      O.push('');
    }
  }

  O.push('## 7. ブログ記事');
  const categoryName = new Map(jaBlogCategoryList().map((c) => [c.id, c.name]));
  for (const p of jaPublishedPosts()) {
    const cat = categoryName.get(p.categoryId);
    const date = (p.publishedAt ?? p.createdAt ?? '').slice(0, 10);
    O.push(`- **${jaPostTitle(p)}**${cat ? `（${cat}）` : ''}${date ? ` ${date}` : ''} → ${JA_SITE}/ja/blog/${p.slug}`);
    if (p.excerpt) O.push(`  ${p.excerpt}`);
  }
  O.push('');

  O.push('## 8. 引用ポリシー');
  for (const line of JA_CITATION_POLICY) O.push(line);
  O.push(jaRobotsCrawlerLine(robots()));
  O.push('');

  return new Response(O.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
