import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import AgarwoodEditionForm from './_components/AgarwoodEditionForm';

export const metadata: Metadata = {
  title: { absolute: '大羅天デジタルエディション — 限定公開 | 本物の沈香、219,000時間の記録' },
  description:
    'ベトナム5省・25年にわたる農場の記録、学名 Aquilaria agallocha Roxburgh のすべて。お申し込みいただいた方にのみお届けする限定デジタルエディションです。',
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  missing_token: '無効なリンクです。お手数ですが、もう一度お申し込みください。',
  not_found: '認証リンクが見つかりません。もう一度お申し込みください。',
  expired: 'リンクの有効期限が切れています。もう一度お申し込みください。',
};

export default async function JaAgarwoodEditionLandingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error ? ERROR_MESSAGES[params.error] : null;

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(1400px 700px at 80% -20%, rgba(184,140,45,0.12), transparent 60%), #050608',
        color: '#fff',
        padding: 'clamp(60px, 10vw, 120px) clamp(20px, 5vw, 40px)',
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 0.85fr)',
          gap: 'clamp(40px, 8vw, 100px)',
          alignItems: 'start',
        }}
      >
        {/* LEFT — narrative */}
        <section>
          <div
            style={{
              fontFamily: "var(--font-mono), ui-monospace, monospace",
              fontSize: '0.66rem',
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              marginBottom: 24,
            }}
          >
            Digital Edition · Limited Access
          </div>
          <h1
            style={{
              fontFamily: "var(--font-serif), serif",
              fontWeight: 300,
              fontSize: 'clamp(1.8rem, 4.4vw, 3rem)',
              lineHeight: 1.3,
              letterSpacing: '-0.01em',
              margin: 0,
              marginBottom: 28,
            }}
          >
            本物の沈香、
            <br />
            <em
              style={{
                color: 'var(--accent)',
                fontStyle: 'normal',
              }}
            >
              219,000時間の記録
            </em>
          </h1>
          <p
            style={{
              fontSize: '1.02rem',
              lineHeight: 1.95,
              color: 'rgba(255,255,255,0.78)',
              marginBottom: 22,
              fontWeight: 300,
            }}
          >
            ベトナム5省、200haの直営農場、25年以上の歳月。韓国食品医薬品安全処（MFDS）が告示する生薬規格集に登録された学名{' '}
            <em style={{ color: 'var(--accent-soft)', fontStyle: 'normal' }}>
              Aquilaria agallocha Roxburgh
            </em>
            {' '}にまつわる記録を一冊にまとめました。
          </p>
          <p
            style={{
              fontSize: '0.92rem',
              lineHeight: 1.95,
              color: 'rgba(255,255,255,0.6)',
              marginBottom: 36,
              fontWeight: 300,
            }}
          >
            本デジタルエディションは、<strong style={{ color: '#fff' }}>大羅天（タラチョン）が直接ご招待する方のみ</strong>に
            ご提供しています。お申し込み後、ご本人確認を経て限定公開リンクをお送りします。リンクの有効期間は14日間です。
          </p>

          {/* what's inside */}
          <div
            style={{
              padding: '24px 26px',
              border: '1px solid rgba(212,168,67,0.22)',
              background: 'rgba(212,168,67,0.04)',
              marginBottom: 28,
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono), ui-monospace, monospace",
                fontSize: '0.62rem',
                letterSpacing: '0.26em',
                color: 'var(--accent)',
                textTransform: 'uppercase',
                marginBottom: 14,
              }}
            >
              Inside this Edition
            </div>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'grid',
                gap: 12,
                fontSize: '0.9rem',
                color: 'rgba(255,255,255,0.78)',
                fontWeight: 300,
                lineHeight: 1.6,
              }}
            >
              {[
                'ベトナム5省・25年以上にわたる直営農場の映像記録',
                '韓国食品医薬品安全処（MFDS）の公式文書4種に記載された沈香の学名',
                '本物の沈香を見極める3つの基準（学名・産地・証明書類）',
                'CITES関連の許可書やISO・GMPなどの認証書の原本',
                '製品ラインアップ7種・お召し上がり方と使い方ガイド',
              ].map((line) => (
                <li key={line} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span
                    style={{
                      flexShrink: 0,
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--accent)',
                      marginTop: 8,
                    }}
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{
              fontFamily: "var(--font-mono), ui-monospace, monospace",
              fontSize: '0.62rem',
              letterSpacing: '0.22em',
              color: 'rgba(255,255,255,0.4)',
              textTransform: 'uppercase',
            }}
          >
            大羅天 · ZOEL LIFE — Since 1998
          </div>
        </section>

        {/* RIGHT — form */}
        <aside
          style={{
            position: 'sticky',
            top: 40,
            padding: 'clamp(28px, 4vw, 40px)',
            border: '1px solid rgba(212,168,67,0.3)',
            background: 'rgba(10,11,16,0.7)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono), ui-monospace, monospace",
              fontSize: '0.62rem',
              letterSpacing: '0.26em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              marginBottom: 12,
            }}
          >
            Request Access
          </div>
          <h2
            style={{
              fontFamily: "var(--font-serif), serif",
              fontWeight: 400,
              fontSize: '1.45rem',
              lineHeight: 1.4,
              margin: 0,
              marginBottom: 24,
              color: '#fff',
            }}
          >
            限定公開リンクを受け取る
          </h2>

          {errorMessage && (
            <div
              style={{
                marginBottom: 22,
                padding: '12px 14px',
                border: '1px solid rgba(255,100,80,0.4)',
                background: 'rgba(255,100,80,0.06)',
                color: 'rgba(255,180,170,0.95)',
                fontSize: '0.82rem',
                lineHeight: 1.6,
              }}
            >
              {errorMessage}
            </div>
          )}

          <Suspense fallback={null}>
            <AgarwoodEditionForm />
          </Suspense>

          <div
            style={{
              marginTop: 28,
              paddingTop: 20,
              borderTop: '1px solid rgba(212,168,67,0.15)',
              fontSize: '0.74rem',
              color: 'rgba(255,255,255,0.45)',
              lineHeight: 1.7,
            }}
          >
            すでにリンクを受け取られた方は、受信メール内のボタンをクリックしてください。
            <br />
            お問い合わせ：{' '}
            <Link href="mailto:hello@daerachoen.com" style={{ color: 'var(--accent-soft)' }}>
              hello@daerachoen.com
            </Link>
          </div>
        </aside>
      </div>

      <style>{`
        @media (max-width: 900px) {
          main > div { grid-template-columns: 1fr !important; }
          aside { position: static !important; }
        }
      `}</style>
    </main>
  );
}
