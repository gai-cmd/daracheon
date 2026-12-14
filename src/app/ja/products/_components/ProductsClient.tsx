'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Product } from '@/data/products';
import styles from '@/app/products/page.module.css';
import { jaHref } from '@/lib/ja/href';
import { formatJaPrice, jaPriceText } from '../_lib/ja-commerce';

function getVariantDisplay(product: Product): {
  badge: string | null;
  priceLabel: string;
  originalPrice?: number;
  discountRate?: number;
  hasRange: boolean;
} {
  const variants = product.variants;
  if (!variants || variants.length === 0) {
    return {
      badge: null,
      priceLabel: jaPriceText(product.priceDisplay),
      originalPrice: product.originalPrice,
      discountRate: product.discountRate,
      hasRange: false,
    };
  }
  const inStockVariants = variants.filter((v) => v.inStock);
  const source = inStockVariants.length > 0 ? inStockVariants : variants;
  const cheapest = source.reduce((a, b) => (a.price > 0 && a.price <= b.price ? a : b), source[0]);
  const minPrice = cheapest?.price ?? 0;
  const badge = `${variants.length}種類のオプション`;
  const priceLabel = minPrice > 0 ? `${formatJaPrice(minPrice)}〜` : jaPriceText(product.priceDisplay);
  return {
    badge,
    priceLabel,
    originalPrice: cheapest?.originalPrice,
    discountRate: cheapest?.discountRate,
    hasRange: variants.length > 1,
  };
}

function productMinPrice(p: Product): number {
  if (p.variants && p.variants.length > 0) {
    return Math.min(...p.variants.map((v) => v.price));
  }
  return 0;
}

interface ProductCategory {
  id: string;
  label: string;
  labelEn: string;
}

interface ProductsClientProps {
  products: Product[];
  productCategories: ProductCategory[];
  activeCategory?: string;
  onCategoryChange?: (cat: string) => void;
}

type SortMode = 'featured' | 'new' | 'price-asc' | 'price-desc';

export default function JaProductsClient({ products, productCategories, activeCategory: controlledCategory, onCategoryChange }: ProductsClientProps) {
  const [internalCategory, setInternalCategory] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const isControlled = controlledCategory !== undefined;
  const activeCategory = isControlled ? controlledCategory : internalCategory;
  const setActiveCategory = isControlled ? (onCategoryChange ?? (() => {})) : setInternalCategory;

  const filtered = useMemo(() => {
    const list = activeCategory === 'all' ? products : products.filter((p) => p.category === activeCategory);
    const sorted = [...list];
    if (sortMode === 'price-asc') sorted.sort((a, b) => productMinPrice(a) - productMinPrice(b));
    else if (sortMode === 'price-desc') sorted.sort((a, b) => productMinPrice(b) - productMinPrice(a));
    // 'new' 정렬은 Product 타입에 date 필드 없어 featured와 동일 동작 (TODO: CMS에 createdAt 추가 시 활성화)
    return sorted;
  }, [activeCategory, sortMode, products]);

  return (
    <>
      {/* FILTER BAR — controlled 모드(hero 탭 사용)에서는 정렬만 표시 */}
      <section className={styles.filters}>
        <div className={styles.wrap}>
          {!isControlled && (
            <div className={styles.filterGroup}>
              {productCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={activeCategory === cat.id ? styles.active : ''}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
          <div className={styles.sortGroup}>
            <span className={styles.count}>
              全<b>{filtered.length}</b>点
            </span>
            <select aria-label="並び替え" value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
              <option value="featured">Featured</option>
              <option value="new">新着順</option>
              <option value="price-asc">価格の安い順</option>
              <option value="price-desc">価格の高い順</option>
            </select>
          </div>
        </div>
      </section>

      {/* GRID */}
      <section className={styles.gridSection}>
        <div className={styles.wrap}>
          <div className={styles.prodGrid}>
            {filtered.length === 0 ? (
              <div className={styles.empty}>このカテゴリーの製品はありません。</div>
            ) : (
              filtered.map((product) => {
                const { priceLabel, originalPrice, discountRate } = getVariantDisplay(product);
                const effectivePrice =
                  product.variants && product.variants.length > 0
                    ? productMinPrice(product)
                    : product.price;
                const hasDiscount =
                  typeof originalPrice === 'number' &&
                  originalPrice > 0 &&
                  product.inStock &&
                  effectivePrice > 0 &&
                  originalPrice > effectivePrice;
                const badge = product.badge ?? (!product.inStock ? 'SOLD' : null);
                const badgeClass =
                  !product.inStock
                    ? styles.prodTagSold
                    : badge && badge.toLowerCase().includes('new')
                      ? styles.prodTagNew
                      : '';
                return (
                  <Link key={product.id} href={jaHref(`/products/${product.slug}`)} className={styles.prod}>
                    <div className={styles.prodImg}>
                      {badge && (
                        <span className={`${styles.prodTag} ${badgeClass}`}>{badge}</span>
                      )}
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          width={600}
                          height={750}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          aria-hidden
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'grid',
                            placeItems: 'center',
                            background:
                              'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(212,168,67,0.08), transparent 70%), linear-gradient(180deg, #1a1d29, #0a0b10)',
                            border: '1px solid rgba(212,168,67,0.18)',
                          }}
                        >
                          <div style={{ textAlign: 'center', padding: 24 }}>
                            <div
                              style={{
                                fontFamily: "var(--font-serif), serif",
                                fontSize: '2.4rem',
                                color: 'var(--accent)',
                                opacity: 0.6,
                                marginBottom: 8,
                                letterSpacing: '0.1em',
                              }}
                            >
                              沈香
                            </div>
                            <div
                              style={{
                                fontFamily: "var(--font-mono), ui-monospace, monospace",
                                fontSize: '0.6rem',
                                letterSpacing: '0.28em',
                                color: 'rgba(255,255,255,0.4)',
                                textTransform: 'uppercase',
                              }}
                            >
                              Image · Coming Soon
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className={styles.prodBody}>
                      <div className={styles.prodCat}>{product.categoryEn}</div>
                      <h3 className={styles.prodTitle}>{product.name}</h3>
                      <p className={styles.prodSub}>{product.shortDescription}</p>
                      <div className={styles.prodMeta}>
                        {product.inStock ? (
                          <div className={styles.prodPrice}>
                            {hasDiscount && (
                              <>
                                <span className={styles.was}>
                                  {formatJaPrice(originalPrice!)}
                                </span>
                                {typeof discountRate === 'number' && discountRate > 0 && (
                                  <span className={styles.discount}>-{discountRate}%</span>
                                )}
                              </>
                            )}
                            {priceLabel}
                          </div>
                        ) : (
                          <div className={styles.prodPrice} style={{ color: 'rgba(255,255,255,0.4)' }}>
                            お問い合わせ
                          </div>
                        )}
                        <div className={styles.prodArrow}>{product.inStock ? '詳しく見る →' : 'お問い合わせ →'}</div>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>
    </>
  );
}
