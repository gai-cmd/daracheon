'use client';

import { useState, type FormEvent } from 'react';
import type { FaqItem } from '@/data/company';
import NaverMap from './NaverMap';
import storyStyles from '@/styles/zoel/story-page.module.css';
import styles from '@/app/company/contact.module.css';
// 데이터 타입은 원본 /company/CompanyContactSection.tsx 의 정의를 그대로 쓴다.
import type { SupportCompanyInfoRow, SupportData } from '@/app/company/CompanyContactSection';

interface CompanyContactSectionProps {
  faqItems: FaqItem[];
  supportData: SupportData | null;
}

const TOPICS = [
  '製品に関するご相談',
  'ご注文・配送',
  '大口注文',
  'メディア取材',
  'その他',
] as const;

// 토픽 라벨 → 서버 스키마의 category 코드.
// 매핑이 없으면 카테고리 라벨이 항상 "제품"으로 고정되어 시트·메일·텔레그램에서 구분이 안 된다.
const TOPIC_TO_CATEGORY: Record<(typeof TOPICS)[number], 'product' | 'order' | 'wholesale' | 'media' | 'other'> = {
  '製品に関するご相談': 'product',
  'ご注文・配送': 'order',
  '大口注文': 'wholesale',
  'メディア取材': 'media',
  'その他': 'other',
};

// 서버(/api/contact)는 한국어 메시지를 돌려준다 — 알려진 문구는 일본어로 바꿔 보여준다.
// 키(한국어)는 서버 응답 매칭용이라 번역하지 않는다.
const SERVER_MESSAGE_JA: Record<string, string> = {
  '이름을 입력해 주세요.': 'お名前を入力してください。',
  '올바른 이메일 주소를 입력해 주세요.': '正しいメールアドレスを入力してください。',
  '문의 내용을 10자 이상 입력해 주세요.': 'お問い合わせ内容は10文字以上で入力してください。',
  '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.': 'リクエストが多すぎます。しばらくしてから再度お試しください。',
  '같은 이메일로는 5분 내 다시 접수할 수 없습니다.': '同じメールアドレスでは、5分以内に再度お問い合わせいただけません。',
};
const SEND_FAILED_JA = '送信に失敗しました。しばらくしてから再度お試しください。';
function toJaMessage(msg: unknown): string {
  if (typeof msg !== 'string' || !msg) return SEND_FAILED_JA;
  if (SERVER_MESSAGE_JA[msg]) return SERVER_MESSAGE_JA[msg];
  // 매핑에 없는 한국어 메시지는 일반 안내로 대체.
  return /[\uAC00-\uD7A3]/.test(msg) ? SEND_FAILED_JA : msg;
}

function FragmentRow({ row }: { row: SupportCompanyInfoRow }) {
  return (
    <>
      <dt>{row.dt}</dt>
      <dd>
        {row.dd}
        {row.bold && (
          <>
            {' '}
            <b>{row.bold}</b>
          </>
        )}
      </dd>
    </>
  );
}

export default function JaCompanyContactSection({ faqItems, supportData }: CompanyContactSectionProps) {
  const productOptions = supportData?.productOptions ?? [];
  const companyInfo = supportData?.companyInfo;
  const mapLabel = supportData?.mapLabel;

  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [formState, setFormState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('✓ お問い合わせを受け付けました');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormState('sending');
    setErrorMsg('');
    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          phone: data.get('phone') || '',
          category: TOPIC_TO_CATEGORY[topic as (typeof TOPICS)[number]] ?? 'other',
          subject: `[${topic}] ${data.get('subject') || 'お問い合わせ'}`,
          message: data.get('message'),
          // honeypot — CSS 로 숨긴 input. 사람은 못 보고 봇만 채움.
          website: data.get('website') || '',
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        const mail = body?.mailSent;
        // 접수는 됐는데 고객 확인 메일이 실패했으면 정직하게 알림.
        // (운영자 알림 메일 실패는 고객에게 노출하지 않음)
        const customerMailFailed = mail && mail.customer === false;
        if (customerMailFailed) {
          console.warn('[Contact Form] 메일 발송 일부 실패', mail);
          setToastMessage('✓ 受け付けました。確認メールの送信に問題があったため、担当者より直接ご連絡いたします。');
        } else {
          setToastMessage('✓ お問い合わせを受け付けました');
        }
        setFormState('sent');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 4000);
        form.reset();
      } else {
        const detail = Array.isArray(body?.errors) && body.errors.length > 0
          ? (body.errors as unknown[]).map(toJaMessage).filter((m, i, arr) => arr.indexOf(m) === i).join(' ')
          : toJaMessage(body?.message);
        setErrorMsg(detail);
        setFormState('error');
      }
    } catch {
      setErrorMsg('ネットワークエラーのため送信できませんでした。しばらくしてから再度お試しください。');
      setFormState('error');
    }
  }

  return (
    <>
      {/* 02 · About — 회사 개요 (회사 정보 + 본사 + 오시는 길 통합) */}
      {(companyInfo || mapLabel) && (
        <section className={`${storyStyles.chapter} ${storyStyles.chapterAlt}`}>
          <div className={storyStyles.wrap}>
            <div className={storyStyles.chapterGrid}>
              <div>
                <div className={storyStyles.chapterNum}>02</div>
                <div className={storyStyles.chapterTag}>About · 会社情報</div>
              </div>
              <div className={storyStyles.chapterBody}>
                <h2>
                  会社<em>概要</em>
                </h2>

                {(() => {
                  const KEEP_IDENTITY = [
                    '상호',
                    '브랜드',
                    '대표자',
                    '주소',
                    '사업자번호',
                    '통신판매업신고번호',
                    '영업등록증',
                    '개인정보보호책임자',
                    '전화',
                    // 일본어 데이터용
                    '商号',
                    'ブランド',
                    '代表',
                    '所在地',
                    '住所',
                    '事業者',
                    '通信販売',
                    '営業登録',
                    '個人情報',
                    '電話',
                  ];
                  const isIdentity = (dt: string) => KEEP_IDENTITY.some((k) => dt.includes(k));
                  const identityRows = companyInfo?.rows.filter((r) => isIdentity(r.dt)) ?? [];
                  return (
                    <div className={styles.identityRow} style={{ marginTop: 24 }}>
                      {identityRows.length > 0 && (
                        <div className={styles.identityGroup}>
                          <div className={styles.identityGroupLabel}>基本情報</div>
                          <dl className={styles.identityDl}>
                            {identityRows.map((row, i) => (
                              <FragmentRow key={`id-${i}`} row={row} />
                            ))}
                          </dl>
                        </div>
                      )}

                      {mapLabel && (
                        <div className={styles.identityGroup}>
                          <div className={styles.identityGroupLabel}>本社所在地</div>
                          <div className={styles.identityMap}>
                            <NaverMap title={mapLabel.title} address={mapLabel.address} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 03 · General Inquiry — 문의 양식 + 전화 CTA (하단) */}
      <section className={storyStyles.chapter} id="contact">
        <div className={storyStyles.wrap}>
          <div className={storyStyles.chapterGrid}>
            <div>
              <div className={storyStyles.chapterNum}>03</div>
              <div className={storyStyles.chapterTag}>General Inquiry · お問い合わせ</div>
            </div>
            <div className={storyStyles.chapterBody}>
              <h2>
                お問い合わせ<em>フォーム</em>
              </h2>
              <p style={{ marginBottom: 36 }}>
                下記のフォームにご記入いただくと、担当者が内容を確認のうえ、24時間以内にご返信いたします。
              </p>

              <form className={styles.inq} onSubmit={handleSubmit}>
                {/*
                  Honeypot — 사람 눈에 안 보이지만 DOM 에는 존재. 자동 봇 대부분이
                  모든 input 을 채우려 하므로 값이 들어오면 봇으로 판단해 침묵 거부.
                  display:none 은 일부 봇이 skip 하므로 화면 밖 + aria-hidden 사용.
                */}
                <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
                  <label htmlFor="website">ウェブサイト（入力しないでください）</label>
                  <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div className={styles.fld}>
                  <label>
                    お問い合わせの種類 <span className={styles.req}>*</span>
                  </label>
                  <div className={styles.topics}>
                    {TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`${styles.topicChip} ${topic === t ? styles.topicChipActive : ''}`}
                        onClick={() => setTopic(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.row2}>
                  <div className={styles.fld}>
                    <label htmlFor="name">
                      お名前 <span className={styles.req}>*</span>
                    </label>
                    <input id="name" name="name" type="text" placeholder="山田 太郎" required />
                  </div>
                  <div className={styles.fld}>
                    <label htmlFor="company">会社名・ご所属</label>
                    <input id="company" name="company" type="text" placeholder="（任意）ご所属" />
                  </div>
                </div>

                <div className={styles.row2}>
                  <div className={styles.fld}>
                    <label htmlFor="email">
                      メールアドレス <span className={styles.req}>*</span>
                    </label>
                    <input id="email" name="email" type="email" placeholder="you@example.com" required />
                  </div>
                  <div className={styles.fld}>
                    <label htmlFor="phone">電話番号</label>
                    <input id="phone" name="phone" type="tel" placeholder="090-0000-0000" />
                  </div>
                </div>

                {productOptions.length > 0 && (
                  <div className={styles.fld}>
                    <label htmlFor="subject">ご関心のある製品・件名</label>
                    <select id="subject" name="subject">
                      {productOptions.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={styles.fld}>
                  <label htmlFor="message">
                    お問い合わせ内容 <span className={styles.req}>*</span>
                    <span style={{ marginLeft: 8, fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)', fontWeight: 400 }}>
                      （10文字以上）
                    </span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    placeholder="お問い合わせ内容をできるだけ詳しくご記入ください。大口注文の場合は、ご希望の数量と納期もあわせてお知らせいただくと、よりスムーズに回答いたします。"
                    minLength={10}
                    maxLength={2000}
                    required
                  />
                </div>

                <div className={styles.consent}>
                  <input type="checkbox" id="cs" required />
                  <label htmlFor="cs">
                    個人情報の収集・利用に同意します。収集した情報はお問い合わせへの回答のみに使用し、3年間保管した後に
                    削除または廃棄します。
                  </label>
                </div>

                {formState === 'error' && (
                  <p style={{ color: '#ff5252', fontSize: '0.85rem' }}>
                    {errorMsg || SEND_FAILED_JA}
                  </p>
                )}

                <div className={styles.submitRow}>
                  <button type="submit" className={styles.submitBtn} disabled={formState === 'sending'}>
                    {formState === 'sending' ? '送信中...' : 'お問い合わせを送信 →'}
                  </button>
                  <span className={styles.hintTxt}>* は必須項目です。24時間以内にご返信いたします。</span>
                </div>
              </form>

            </div>
          </div>
        </div>
      </section>

      {/* 04 · FAQ — 자주 묻는 질문 */}
      {faqItems.length > 0 && (
        <section className={`${storyStyles.chapter} ${storyStyles.chapterAlt}`} id="faq">
          <div className={storyStyles.wrap}>
            <div className={storyStyles.chapterGrid}>
              <div>
                <div className={storyStyles.chapterNum}>04</div>
                <div className={storyStyles.chapterTag}>FAQ</div>
              </div>
              <div className={storyStyles.chapterBody}>
                <h2>
                  よくある<em>ご質問</em>
                </h2>
                <div className={styles.faqList} style={{ marginTop: 28 }}>
                  {faqItems.map((item, i) => (
                    <div key={i} className={`${styles.faqItem} ${openFaq === i ? styles.faqOpen : ''}`}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                        aria-expanded={openFaq === i}
                        aria-controls={`company-faq-answer-${i}`}
                      >
                        <span>{item.question}</span>
                        <span className={styles.chevron}>▼</span>
                      </button>
                      {/* 답은 늘 HTML 에 두고 닫힌 항목만 hidden — FAQPage JSON-LD 와 같은 데이터(faq)라 글자가 같다. */}
                      <div id={`company-faq-answer-${i}`} className={styles.faqAnswer} hidden={openFaq !== i}>
                        {item.answer}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TOAST */}
      {showToast && (
        <div className={styles.toast}>
          {toastMessage}
        </div>
      )}
    </>
  );
}
