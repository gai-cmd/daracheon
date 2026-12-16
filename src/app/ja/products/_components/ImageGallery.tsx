'use client';

import ClickStat from '@/components/analytics/ClickStat';
import { useState } from 'react';
import Image from 'next/image';
import { jaProductImageAlt as productImageAlt } from '../_lib/ja-commerce';

interface Props {
  /** SPEC-20261216-thumb-clicks: GA4 content_id prefix for this product's images. */
  trackKey?: string;
  primary: string;
  gallery?: string[];
  alt: string;
  /** 카테고리 라벨 — 이미지 alt "<제품명> <라벨> 제품 사진 N" 조합용. */
  categoryLabel?: string;
  badge?: string;
  outOfStock?: boolean;
}

function isVideo(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

export default function JaImageGallery({ primary, gallery, alt, categoryLabel, badge, outOfStock, trackKey }: Props) {
  const allImages = [primary, ...(gallery ?? []).filter((url) => url && url !== primary)];
  const [activeIdx, setActiveIdx] = useState(0);
  const activeImage = allImages[activeIdx] ?? primary;

  return (
    <div>
      <div
        className="relative aspect-square overflow-hidden bg-white"
        data-track-id={trackKey ? `${trackKey}:main` : undefined}
      >
        {activeImage ? (
          isVideo(activeImage) ? (
            <video
              key={activeImage}
              src={activeImage}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <Image
              src={activeImage}
              alt={productImageAlt(alt, categoryLabel, activeIdx + 1)}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority={activeIdx === 0}
              className="object-cover"
            />
          )
        ) : (
          <div className="flex h-full items-center justify-center text-neutral-300">画像はありません</div>
        )}
        {badge && (
          <span className="absolute top-6 left-6 bg-gold-500 px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-[#0a0b10]">
            {badge}
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-6 right-6 bg-[#0a0b10]/80 px-3 py-1 text-[0.65rem] uppercase tracking-[0.2em] text-white">
            お問い合わせ
          </span>
        )}
      </div>

      {trackKey && <ClickStat id={`${trackKey}:main`} />}

      {allImages.length > 1 && (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {allImages.map((img, idx) => (
            <div key={`${img}-${idx}`}>
            <button
              data-track-id={trackKey ? `${trackKey}:img:${idx + 1}` : undefined}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`relative block aspect-square w-full overflow-hidden border-2 transition ${
                idx === activeIdx ? 'border-gold-500' : 'border-neutral-200 hover:border-gold-300'
              }`}
            >
              {isVideo(img) ? (
                <>
                  <video src={img} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                  </span>
                </>
              ) : (
                <Image src={img} alt={productImageAlt(alt, categoryLabel, idx + 1)} fill sizes="120px" className="object-cover" />
              )}
            </button>
            {trackKey && <ClickStat id={`${trackKey}:img:${idx + 1}`} compact />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
