import Link from 'next/link';
import type { Metadata } from 'next';

// 일본어판 404 — 원본 src/app/not-found.tsx 와 같은 모양. noindex 는 /ja 레이아웃이 건다.
export const metadata: Metadata = {
  title: 'ページが見つかりません（404）',
  description: 'お探しのページは存在しないか、移動した可能性があります。',
};

export default function JaNotFound() {
  return (
    <section className="min-h-[80vh] flex items-center justify-center bg-[#0a0b10] text-white px-6">
      <div className="text-center">
        <div className="font-display text-[8rem] font-light text-gold-500/30 leading-none mb-4">
          404
        </div>
        <h1 className="font-serif text-2xl mb-4">ページが見つかりません</h1>
        <p className="text-sm text-white/50 mb-8 max-w-md mx-auto">
          お探しのページは存在しないか、移動した可能性があります。
        </p>
        <Link href="/ja" className="btn btn-gold">
          トップページへ戻る
        </Link>
      </div>
    </section>
  );
}
