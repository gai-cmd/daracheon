'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface FormState {
  name: string;
  email: string;
  company: string;
  role: string;
}

// value 는 한국어판과 같은 값으로 저장(어드민 리드 목록 일관성), 화면 라벨만 일본어.
const ROLES = [
  { value: '경영진 / 임원', label: '経営陣 / 役員' },
  { value: '구매 / 소싱', label: '購買 / 調達' },
  { value: 'MD / 바이어', label: 'MD / バイヤー' },
  { value: '마케팅 / 브랜드', label: 'マーケティング / ブランド' },
  { value: '미디어 / 기자', label: 'メディア / 記者' },
  { value: '기타', label: 'その他' },
];

/** API 응답 문구는 한국어이므로 상태 코드로 일본어 안내를 고른다. */
function jaErrorMessage(status: number, message?: string): string {
  if (status === 429) {
    return message && /이메일/.test(message)
      ? '同じメールアドレスで最近お申し込みいただいています。受信トレイをご確認ください。（1時間後に再度お申し込みいただけます）'
      : 'リクエストが集中しています。しばらくしてから再度お試しください。';
  }
  if (status === 400) return 'お名前とメールアドレスを正しくご入力ください。';
  return 'お申し込みの処理中にエラーが発生しました。';
}

export default function JaAgarwoodEditionForm() {
  const router = useRouter();
  const sp = useSearchParams();

  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    company: '',
    role: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/agarwood-edition/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          utm_source: sp.get('utm_source') ?? undefined,
          utm_medium: sp.get('utm_medium') ?? undefined,
          utm_campaign: sp.get('utm_campaign') ?? undefined,
          referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        }),
      });
      const data = (await res.json()) as { success: boolean; message?: string; errors?: string[] };
      if (!res.ok || !data.success) {
        setError(jaErrorMessage(res.status, data.message));
        setSubmitting(false);
        return;
      }
      router.push('/ja/agarwood-edition/sent');
    } catch (err) {
      void err;
      setError('ネットワークエラーが発生しました。');
      setSubmitting(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '14px 16px',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(212,168,67,0.25)',
    color: '#fff',
    fontSize: '0.95rem',
    fontFamily: "var(--font-sans), sans-serif",
    outline: 'none',
    transition: 'border-color 200ms',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontFamily: "var(--font-mono), ui-monospace, monospace",
    fontSize: '0.62rem',
    letterSpacing: '0.24em',
    textTransform: 'uppercase',
    color: 'var(--accent-soft)',
    marginBottom: 10,
  };

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <label htmlFor="name" style={labelStyle}>
          お名前 *
        </label>
        <input
          id="name"
          required
          maxLength={50}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          style={inputStyle}
          autoComplete="name"
        />
      </div>

      <div>
        <label htmlFor="email" style={labelStyle}>
          メールアドレス *
        </label>
        <input
          id="email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          style={inputStyle}
          autoComplete="email"
          placeholder="business@company.com"
        />
        <p
          style={{
            marginTop: 8,
            fontSize: '0.74rem',
            color: 'rgba(255,255,255,0.45)',
            lineHeight: 1.6,
          }}
        >
          ご入力いただいたメールアドレスに限定公開リンクをお送りします。
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <label htmlFor="company" style={labelStyle}>
            会社名
          </label>
          <input
            id="company"
            maxLength={80}
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            style={inputStyle}
            autoComplete="organization"
          />
        </div>
        <div>
          <label htmlFor="role" style={labelStyle}>
            役職・ご担当業務
          </label>
          <select
            id="role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}
          >
            <option value="">選択しない</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value} style={{ background: '#0a0b10' }}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '12px 16px',
            border: '1px solid rgba(255,100,80,0.4)',
            background: 'rgba(255,100,80,0.06)',
            color: 'rgba(255,180,170,0.95)',
            fontSize: '0.85rem',
            lineHeight: 1.6,
          }}
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        style={{
          marginTop: 8,
          padding: '18px 28px',
          background: submitting ? 'rgba(184,140,45,0.5)' : 'var(--accent)',
          color: 'var(--lx-black)',
          border: 'none',
          fontFamily: "var(--font-mono), ui-monospace, monospace",
          fontSize: '0.78rem',
          letterSpacing: '0.24em',
          textTransform: 'uppercase',
          fontWeight: 600,
          cursor: submitting ? 'not-allowed' : 'pointer',
          transition: 'background 200ms',
        }}
      >
        {submitting ? '処理中…' : 'デジタルエディションを受け取る →'}
      </button>

      <p
        style={{
          fontSize: '0.7rem',
          color: 'rgba(255,255,255,0.4)',
          lineHeight: 1.7,
          marginTop: 4,
        }}
      >
        フォームをご送信いただくと、大羅天の個人情報保護方針に同意したものとみなされます。マーケティングメールの受信は
        いつでも解除できます。
      </p>
    </form>
  );
}
