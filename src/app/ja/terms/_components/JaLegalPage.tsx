import LegalMarkdown from '@/components/ui/LegalMarkdown';
import styles from '@/components/ui/LegalPage.module.css';
import { jaHref } from '@/lib/ja/href';

interface Props {
  kicker: string;
  title: string;
  effectiveDate?: string;
  content: string;
}

// 일본어 참고 번역 고지 — 법적 문서는 한국어 원문이 우선한다.
const REFERENCE_NOTICE =
  '本ページは韓国語原文の参考訳です。内容に相違がある場合は韓国語原文が優先します。';

/** 원본 LegalPage 의 일본어판 — 라벨 번역, 참고 번역 고지, 본문 내부 링크의 /ja 변환. */
export default function JaLegalPage({ kicker, title, effectiveDate, content }: Props) {
  const body = content.replace(/\]\((\/[^)\s]*)\)/g, (_m, href: string) => `](${jaHref(href)})`);
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.kicker}>{kicker}</div>
          <h1 className={styles.title}>{title}</h1>
          {effectiveDate && <p className={styles.meta}>施行日：{effectiveDate}</p>}
          <p className={styles.meta}>{REFERENCE_NOTICE}</p>
        </div>
      </header>
      <section className={styles.body}>
        <div className={styles.inner}>
          <LegalMarkdown content={body} />
        </div>
      </section>
    </article>
  );
}
