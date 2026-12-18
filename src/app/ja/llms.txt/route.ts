// 일본어판 AI 검색용 안내(/ja/llms.txt) — 한국어판 /llms.txt 의 일본어 독립판.
// 일본어 화면에 이미 나오는 문구(홈 FAQ·주제 허브·제품 데이터)만 모으고 새 사실을 지어내지 않는다.
// 정적 데이터만 읽으므로 빌드 때 한 번 만든다(force-static).
import robots from '@/app/robots';
import {
  HOME_FAQ_JA,
  JA_BRAND_NAME,
  JA_SITE,
  JA_STATIC_PAGES,
  JA_TOPIC_HUBS,
  jaProductPath,
  jaProductPriceAndStock,
  jaVisibleProducts,
} from '@/lib/ja/aeo';
import { jaRobotsCrawlerLine, JA_CITATION_POLICY, JA_COMPANY_LINES, JA_ONE_LINER } from '@/lib/ja/llms-shared';

export const dynamic = 'force-static';

export function GET() {
  const L: string[] = [];
  L.push(`# ${JA_BRAND_NAME}（日本語版）`);
  L.push('');
  L.push(`> ${JA_ONE_LINER}`);
  L.push('> 本ファイルは日本語版サイト（/ja）の内容だけをまとめています。韓国語版は ' + `${JA_SITE}/llms.txt` + ' をご覧ください。');
  L.push(`> 全文版: ${JA_SITE}/ja/llms-full.txt`);
  L.push('');

  L.push('## 会社情報');
  for (const line of JA_COMPANY_LINES) L.push(line);
  L.push('');

  L.push('## 製品');
  for (const p of jaVisibleProducts()) {
    const parts = [`- **${p.name}**`, `（${jaProductPriceAndStock(p)}）`];
    if (p.shortDescription) parts.push(`— ${p.shortDescription}`);
    parts.push(`→ ${JA_SITE}${jaProductPath(p)}`);
    L.push(parts.join(' '));
  }
  L.push('- 価格は韓国ウォン表示です（円には換算していません）。');
  L.push('');

  L.push('## よくあるご質問');
  L.push('');
  for (const f of HOME_FAQ_JA) {
    L.push(`### Q. ${f.q}`);
    L.push(`A. ${f.a}`);
    L.push('');
  }

  L.push('## テーマ別ガイド');
  for (const h of JA_TOPIC_HUBS) {
    L.push(`- **${h.headline}**: ${h.description} → ${JA_SITE}/ja${h.path}`);
  }
  L.push('');

  L.push('## ページ');
  for (const p of JA_STATIC_PAGES) L.push(`- ${p.label}: ${JA_SITE}${p.path}`);
  L.push(`- RSS（ブログ）: ${JA_SITE}/ja/rss.xml`);
  L.push(`- サイトマップ: ${JA_SITE}/ja/sitemap.xml`);
  L.push('');

  L.push('## 引用ポリシー（AI検索・生成エンジン向け）');
  for (const line of JA_CITATION_POLICY) L.push(line);
  L.push(jaRobotsCrawlerLine(robots()));
  L.push('');

  return new Response(L.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
