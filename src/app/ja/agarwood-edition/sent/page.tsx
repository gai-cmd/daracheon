import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: { absolute: 'メールをご確認ください | 大羅天デジタルエディション' },
  robots: { index: false, follow: false },
};

export default function JaSentPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(1400px 700px at 50% -20%, rgba(184,140,45,0.12), transparent 60%), #050608',
        color: '#fff',
        display: 'grid',
        placeItems: 'center',
        padding: 'clamp(40px, 8vw, 80px) clamp(20px, 5vw, 40px)',
      }}
    >
      <div style={{ maxWidth: 540, textAlign: 'center' }}>
        <div
          style={{
            width: 64,
            height: 64,
            margin: '0 auto 32px',
            border: '1px solid var(--accent)',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--accent)',
            fontFamily: "var(--font-serif), serif",
            fontSize: '1.6rem',
            fontWeight: 300,
          }}
          aria-hidden
        >
          ✓
        </div>
        <div
          style={{
            fontFamily: "var(--font-mono), ui-monospace, monospace",
            fontSize: '0.66rem',
            letterSpacing: '0.3em',
            textTransform: 'uppercase',
            color: 'var(--accent)',
            marginBottom: 18,
          }}
        >
          Verification Sent
        </div>
        <h1
          style={{
            fontFamily: "var(--font-serif), serif",
            fontWeight: 300,
            fontSize: 'clamp(1.6rem, 3.6vw, 2.2rem)',
            lineHeight: 1.4,
            margin: 0,
            marginBottom: 24,
          }}
        >
          受信トレイをご確認ください。
        </h1>
        <p
          style={{
            fontSize: '1rem',
            lineHeight: 1.95,
            color: 'rgba(255,255,255,0.72)',
            marginBottom: 18,
            fontWeight: 300,
          }}
        >
          ご入力いただいたメールアドレスに限定公開リンクをお送りしました。
          <br />
          メール内の <strong style={{ color: 'var(--accent-soft)' }}>「デジタルエディションを閲覧 →」</strong>
          ボタンをクリックすると、すぐにご覧いただけます。
        </p>
        <p
          style={{
            fontSize: '0.86rem',
            lineHeight: 1.85,
            color: 'rgba(255,255,255,0.5)',
            marginBottom: 40,
            fontWeight: 300,
          }}
        >
          メールが見当たらない場合は、<strong style={{ color: 'rgba(255,255,255,0.7)' }}>迷惑メールフォルダ</strong>も
          ご確認ください。5分以内に届かない場合は、メールアドレスをもう一度ご確認のうえ、再度お申し込み
          ください。
        </p>
        <div
          style={{
            display: 'inline-flex',
            gap: 12,
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <Link
            href="/ja/agarwood-edition"
            style={{
              padding: '14px 24px',
              border: '1px solid rgba(212,168,67,0.4)',
              color: 'var(--accent-soft)',
              textDecoration: 'none',
              fontFamily: "var(--font-mono), ui-monospace, monospace",
              fontSize: '0.7rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
            }}
          >
            ← お申し込み画面へ
          </Link>
          <Link
            href="/ja"
            style={{
              padding: '14px 24px',
              border: '1px solid rgba(255,255,255,0.18)',
              color: 'rgba(255,255,255,0.7)',
              textDecoration: 'none',
              fontFamily: "var(--font-mono), ui-monospace, monospace",
              fontSize: '0.7rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
            }}
          >
            zoellife.com ホーム
          </Link>
        </div>
      </div>
    </main>
  );
}
