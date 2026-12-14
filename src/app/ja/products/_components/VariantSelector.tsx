'use client';

import { useState } from 'react';
import type { ProductVariant } from '@/data/products';
import { formatJaPrice, jaPriceText } from '../_lib/ja-commerce';

interface Props {
  variants: ProductVariant[];
  basePrice: number;
  basePriceDisplay: string;
  baseOriginalPrice?: number;
  baseDiscountRate?: number;
}

// price (숫자) 가 있으면 항상 그것으로부터 표시 문자열을 산출해 stale priceDisplay 가
// 새 가격을 가리는 사고를 막는다. price === 0 일 때만 priceDisplay/fallback 사용.
function formatPrice(price: number, fallback: string, displayOverride?: string): string {
  if (price > 0) return formatJaPrice(price);
  if (displayOverride && displayOverride.trim()) return jaPriceText(displayOverride);
  return jaPriceText(fallback);
}

function PriceBlock({
  price,
  originalPrice,
  discountRate,
  fallback,
  displayOverride,
}: {
  price: number;
  originalPrice?: number;
  discountRate?: number;
  fallback: string;
  displayOverride?: string;
}) {
  const hasDiscount =
    typeof originalPrice === 'number' && originalPrice > 0 && originalPrice > price && price > 0;
  return (
    <div className="flex items-baseline gap-3 flex-wrap">
      {hasDiscount && (
        <>
          <span className="text-sm text-neutral-400 line-through font-mono tracking-wide">
            {formatJaPrice(originalPrice!)}
          </span>
          {typeof discountRate === 'number' && discountRate > 0 && (
            <span className="text-sm font-semibold text-rose-500 font-mono">
              -{discountRate}%
            </span>
          )}
        </>
      )}
      <span className="font-display text-3xl text-gold-500">
        {formatPrice(price, fallback, displayOverride)}
      </span>
    </div>
  );
}

export default function JaVariantSelector({ variants, basePrice, basePriceDisplay, baseOriginalPrice, baseDiscountRate }: Props) {
  const defaultVariant = variants.find((v) => v.inStock) ?? variants[0];
  const [selectedId, setSelectedId] = useState<string | undefined>(defaultVariant?.id);

  if (!variants || variants.length === 0) {
    return (
      <div className="mt-8 border-t border-neutral-200 pt-8">
        <PriceBlock
          price={basePrice}
          originalPrice={baseOriginalPrice}
          discountRate={baseDiscountRate}
          fallback={basePriceDisplay}
        />
      </div>
    );
  }

  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];

  return (
    <div className="mt-8 border-t border-neutral-200 pt-8">
      <p className="mb-4 text-[0.68rem] tracking-[0.25em] uppercase text-gold-500">オプションを選択</p>
      <div className="space-y-2">
        {variants.map((v) => {
          const isSelected = v.id === selectedId;
          const isAvailable = v.inStock;
          return (
            <button
              key={v.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => setSelectedId(v.id)}
              className={`
                flex w-full items-center justify-between border px-4 py-3 text-left transition
                ${
                  isSelected
                    ? 'border-gold-500 bg-gold-500/5'
                    : 'border-neutral-200 hover:border-gold-400'
                }
                ${!isAvailable ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
              `}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`inline-block h-4 w-4 rounded-full border ${
                    isSelected ? 'border-gold-500 bg-gold-500' : 'border-neutral-300'
                  }`}
                />
                <span className="text-sm text-white">{v.label || 'オプション'}</span>
                {!isAvailable && (
                  <span className="ml-2 text-[0.65rem] tracking-wider text-neutral-400">品切れ</span>
                )}
              </span>
              <span className="flex flex-col items-end">
                {typeof v.originalPrice === 'number' && v.originalPrice > v.price && v.price > 0 && (
                  <span className="flex items-baseline gap-1.5">
                    <span className="text-[0.7rem] text-neutral-400 line-through font-mono">
                      {formatJaPrice(v.originalPrice)}
                    </span>
                    {typeof v.discountRate === 'number' && v.discountRate > 0 && (
                      <span className="text-[0.7rem] font-semibold text-rose-500 font-mono">
                        -{v.discountRate}%
                      </span>
                    )}
                  </span>
                )}
                <span className="font-display text-base text-gold-600">
                  {formatPrice(v.price, 'お問い合わせ', v.priceDisplay)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex items-baseline justify-between gap-3">
        <span className="text-[0.68rem] tracking-[0.2em] uppercase text-neutral-400 flex-shrink-0">選択中のオプション</span>
        <PriceBlock
          price={selected.price}
          originalPrice={selected.originalPrice}
          discountRate={selected.discountRate}
          fallback={basePriceDisplay}
          displayOverride={selected.priceDisplay}
        />
      </div>
    </div>
  );
}
