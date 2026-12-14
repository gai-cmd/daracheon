'use client';

import { useState, useEffect, useCallback } from 'react';

interface ProductOption {
  id: string;
  name: string;
}

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

// value 는 API·관리자 화면이 쓰는 저장값(한국어판과 동일)이라 그대로 두고 라벨만 번역한다.
const AGE_OPTIONS = [
  { value: '', label: '選択しない' },
  { value: '20대', label: '20代' },
  { value: '30대', label: '30代' },
  { value: '40대', label: '40代' },
  { value: '50대', label: '50代' },
  { value: '60대 이상', label: '60代以上' },
];

interface StarRatingProps {
  value: number;
  onChange: (v: number) => void;
}

function StarRating({ value, onChange }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex gap-1" role="group" aria-label="評価を選択">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          aria-label={`${star}点`}
          className="text-2xl transition-colors focus:outline-none"
        >
          <span
            className={
              star <= (hovered || value)
                ? 'text-amber-400'
                : 'text-neutral-300'
            }
          >
            ★
          </span>
        </button>
      ))}
      {value > 0 && (
        <span className="ml-2 text-sm text-neutral-500 self-center">{value}点</span>
      )}
    </div>
  );
}

export default function JaReviewFormModal() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // 폼 상태
  const [author, setAuthor] = useState('');
  const [age, setAge] = useState('');
  const [product, setProduct] = useState('');
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  // 제품 목록 fetch
  useEffect(() => {
    if (!open) return;
    // 일본어판: 원본 /api/products 는 한국어 상품명을 주므로 일본어 상품 데이터를 쓴다.
    import('@/content/ja/products.json')
      .then(({ default: list }) => ({
        products: list
          .filter((p) => p.published !== false)
          .map((p) => ({ id: p.id, name: p.name })),
      }))
      .then((data: { products?: ProductOption[] }) => {
        if (Array.isArray(data.products)) {
          setProducts(data.products);
          if (data.products.length > 0 && !product) {
            setProduct(data.products[0].name);
          }
        }
      })
      .catch(() => {
        // 실패 시 정적 목록 사용
        const fallback: ProductOption[] = [
          { id: 'p1', name: '「眞」沈香オイルカプセル' },
          { id: 'p2', name: '沈香丹（チンヒャンダン）' },
          { id: 'p3', name: '沈香線香' },
          { id: 'p4', name: '沈香水' },
          { id: 'p5', name: '沈香茶' },
        ];
        setProducts(fallback);
        if (!product) setProduct(fallback[0].name);
      });
  // product을 deps에 포함하면 무한루프 — 의도적으로 제외
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ESC 닫기
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
  }, []);

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, handleKeyDown]);

  function resetForm() {
    setAuthor('');
    setAge('');
    setProduct(products[0]?.name ?? '');
    setRating(0);
    setTitle('');
    setContent('');
    setSubmitState('idle');
    setErrorMsg('');
  }

  function handleClose() {
    setOpen(false);
    if (submitState !== 'submitting') resetForm();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!author.trim()) { setErrorMsg('お名前を入力してください。'); return; }
    if (!product) { setErrorMsg('製品を選択してください。'); return; }
    if (rating < 1) { setErrorMsg('評価を選択してください。'); return; }
    if (!title.trim()) { setErrorMsg('タイトルを入力してください。'); return; }
    if (content.trim().length < 10) { setErrorMsg('本文は10文字以上で入力してください。'); return; }

    setSubmitState('submitting');

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, age, product, rating, title, content }),
      });
      if (!res.ok) {
        // API 오류 문구는 한국어라 화면에는 일본어 안내를 보여 준다.
        throw new Error('サーバーエラーが発生しました。しばらくしてから再度お試しください。');
      }
      setSubmitState('success');
      // 3초 후 자동 닫힘
      setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (err) {
      const msg = err instanceof Error && /[ぁ-んァ-ヶ一-龠]/.test(err.message) ? err.message : 'エラーが発生しました。しばらくしてから再度お試しください。';
      setErrorMsg(msg);
      setSubmitState('error');
    }
  }

  return (
    <>
      {/* 리뷰 작성하기 버튼 (우측 하단 고정) */}
      <button
        onClick={() => { resetForm(); setOpen(true); }}
        className="fixed bottom-8 right-8 z-40 inline-flex items-center gap-2 px-5 py-3 bg-[#0a0b10] text-white text-sm font-medium tracking-wider shadow-lg hover:bg-neutral-800 transition-colors"
        aria-label="レビューを書く"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        レビューを書く
      </button>

      {/* 모달 오버레이 */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
        >
          <div className="relative w-full max-w-lg bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* 헤더 */}
            <div className="sticky top-0 bg-white border-b border-neutral-100 px-8 py-5 flex items-center justify-between z-10">
              <div>
                <h2 className="font-serif text-xl">レビューを書く</h2>
                <p className="text-xs text-neutral-400 mt-0.5">ぜひご感想をお寄せください</p>
              </div>
              <button
                onClick={handleClose}
                className="p-2 text-neutral-400 hover:text-neutral-700 transition-colors"
                aria-label="閉じる"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 성공 화면 */}
            {submitState === 'success' ? (
              <div className="px-8 py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
                  <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="font-serif text-xl mb-3">レビューを受け付けました</h3>
                <p className="text-sm text-neutral-500 leading-7">
                  貴重なご感想をありがとうございます。<br />
                  内容を確認し、承認後に掲載いたします。掲載までに通常<span className="text-neutral-700 font-medium">1〜2営業日</span>ほどかかります。
                </p>
                <p className="text-xs text-neutral-400 mt-4">3秒後に自動で閉じます。</p>
              </div>
            ) : (
              /* 폼 */
              <form onSubmit={handleSubmit} className="px-8 py-6 space-y-5">
                {/* 안내 문구 */}
                <div className="bg-amber-50 border border-amber-100 px-4 py-3 text-xs text-amber-700 leading-6">
                  お寄せいただいたレビューは、内容を確認し、承認後に掲載いたします（通常1〜2営業日程度）。
                </div>

                {/* 이름 */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    お名前 <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    maxLength={20}
                    placeholder="山田＊子"
                    className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-colors"
                  />
                </div>

                {/* 나이대 (optional) */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    年代<span className="text-neutral-400 text-xs font-normal">（任意）</span>
                  </label>
                  <select
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3 py-2.5 border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-colors"
                  >
                    {AGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                {/* 구매한 제품 */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    ご購入いただいた製品 <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                    className="w-full px-3 py-2.5 border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-colors"
                  >
                    {products.length === 0 && (
                      <option value="">読み込み中…</option>
                    )}
                    {products.map((p) => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* 별점 */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    評価 <span className="text-red-400">*</span>
                  </label>
                  <StarRating value={rating} onChange={setRating} />
                </div>

                {/* 제목 */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    タイトル <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={100}
                    placeholder="ひと言でまとめてください"
                    className="w-full px-3 py-2.5 border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-colors"
                  />
                </div>

                {/* 내용 */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    本文 <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    maxLength={2000}
                    rows={5}
                    placeholder="製品をお使いになったご感想を詳しくお聞かせください（10文字以上）"
                    className="w-full px-3 py-2.5 border border-neutral-200 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-colors"
                  />
                  <p className="text-right text-xs text-neutral-400 mt-1">{content.length} / 2000</p>
                </div>

                {/* 에러 메시지 */}
                {errorMsg && (
                  <p className="text-sm text-red-500 bg-red-50 px-3 py-2 border border-red-100">
                    {errorMsg}
                  </p>
                )}

                {/* 제출 버튼 */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitState === 'submitting'}
                    className="w-full py-3 bg-[#0a0b10] text-white text-sm font-medium tracking-wider hover:bg-neutral-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {submitState === 'submitting' ? (
                      <span className="inline-flex items-center gap-2 justify-center">
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                        </svg>
                        送信中…
                      </span>
                    ) : 'レビューを送信する'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
