'use client';

import {
  calculateDiscountPercent,
  formatDzd,
  pickLocalized,
  type ProductDTO,
} from '@store/shared';
import { Check, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { resolveImageUrl } from '@/lib/api';

export function ProductCard({ product }: { product: ProductDTO }) {
  const { locale, t } = useLanguage();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const title = pickLocalized(product.nameFr, product.nameAr, locale);
  const discount = calculateDiscountPercent(product.priceDzd, product.compareAtPriceDzd);
  const outOfStock = product.totalStock <= 0;
  const imageSrc = resolveImageUrl(product.images[0]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group flex flex-col rounded-2xl border border-[#E5E5E7] bg-white p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/[0.04]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F5F5F7]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={title}
            loading="lazy"
            className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[#6E6E73]">
            {title}
          </div>
        )}

        <div className="absolute start-2.5 top-2.5 flex flex-wrap gap-1.5">
          {discount && (
            <span className="rounded-full bg-[#1D1D1F] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              -{discount}%
            </span>
          )}
          {product.isNewArrival && !discount && (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#1D1D1F] shadow-sm">
              {locale === 'ar' ? 'جديد' : 'Nouveau'}
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-medium text-white">
              {t.product.outOfStock}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6E6E73]">
              {product.brand?.name || ''}
            </span>
            {product.variants.length > 0 && (
              <div className="flex items-center gap-1">
                {product.variants.slice(0, 4).map((v) => (
                  <span
                    key={v.sku}
                    title={v.name}
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: v.colorHex }}
                  />
                ))}
              </div>
            )}
          </div>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-[#1D1D1F] group-hover:text-[#0071E3] transition-colors">
            {title}
          </h3>
        </div>

        <div className="mt-2 flex items-end justify-between gap-2 pt-2 border-t border-[#F5F5F7]">
          <div>
            <p className="text-sm sm:text-base font-bold text-[#1D1D1F]">
              {formatDzd(product.priceDzd, locale)}
            </p>
            {product.compareAtPriceDzd && product.compareAtPriceDzd > product.priceDzd && (
              <p className="text-xs text-[#6E6E73] line-through">
                {formatDzd(product.compareAtPriceDzd, locale)}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              outOfStock
                ? 'cursor-not-allowed bg-[#F5F5F7] text-[#6E6E73]'
                : added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white'
            }`}
            aria-label={t.product.addToCart}
            title={t.product.addToCart}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </Link>
  );
}
