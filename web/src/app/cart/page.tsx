'use client';

import {
  formatDzd,
  pickLocalized,
  type CartValidationResult,
  type DeliveryWilayaDTO,
} from '@store/shared';
import { AlertTriangle, ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

export default function CartPage() {
  const { locale, dir, t } = useLanguage();
  const { items, subtotalDzd, updateQuantity, removeItem, toCartInputs } = useCart();

  const [validation, setValidation] = useState<CartValidationResult | null>(null);
  const [wilayas, setWilayas] = useState<DeliveryWilayaDTO[]>([]);
  const [selectedWilaya, setSelectedWilaya] = useState('16');

  useEffect(() => {
    apiClient.getDeliveryWilayas().then(setWilayas).catch(() => {});
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      setValidation(null);
      return;
    }
    apiClient
      .validateCart(toCartInputs())
      .then((res) => setValidation(res))
      .catch(() => {});
  }, [items]);

  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const activeWilaya = wilayas.find((w) => w.wilayaCode === selectedWilaya);
  const deliveryFee = activeWilaya?.feeDzd ?? 0;
  const effectiveSubtotal = validation ? validation.subtotalDzd : subtotalDzd;
  const hasStockIssues = Boolean(validation && !validation.valid);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#1D1D1F]">{t.cart.emptyTitle}</h1>
        <p className="mt-2 text-sm text-[#6E6E73]">{t.cart.emptyDesc}</p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-semibold text-white hover:bg-black"
        >
          <span>{t.cart.browseShop}</span>
          <Arrow className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">
        {t.cart.title}
      </h1>

      {hasStockIssues && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">{t.cart.stockWarning}</p>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => {
            const validatedLine = validation?.items.find(
              (v) =>
                v.productId === item.productId &&
                (v.variantName || '') === (item.variantName || ''),
            );
            const liveMax = validatedLine ? validatedLine.availableStock : item.maxStock;
            const livePrice = validatedLine ? validatedLine.unitPriceDzd : item.priceDzd;
            const outOfStock = validatedLine ? validatedLine.availableStock <= 0 : false;
            const title = pickLocalized(item.nameFr, item.nameAr, locale);

            return (
              <div
                key={`${item.productId}-${item.variantName || 'default'}`}
                className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#E5E5E7] bg-white p-4"
              >
                <Link
                  href={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F5F7] p-2"
                >
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={title}
                    className="h-full w-full object-contain"
                  />
                </Link>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-medium uppercase text-[#6E6E73]">{item.brandName}</p>
                  <Link
                    href={`/product/${item.slug}`}
                    className="block text-base font-semibold text-[#1D1D1F] hover:text-[#0071E3]"
                  >
                    {title}
                  </Link>
                  {item.variantName && (
                    <div className="flex items-center gap-1.5 text-xs text-[#6E6E73]">
                      {item.colorHex && (
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: item.colorHex }}
                        />
                      )}
                      <span>{item.variantName}</span>
                    </div>
                  )}
                  <p className="text-sm font-bold text-[#1D1D1F] pt-1">
                    {formatDzd(livePrice, locale)}
                  </p>
                  {outOfStock ? (
                    <p className="text-xs font-semibold text-red-600">{t.product.outOfStock}</p>
                  ) : (
                    validatedLine?.adjusted && (
                      <p className="text-xs font-medium text-amber-700">
                        {locale === 'ar'
                          ? `الكمية المتاحة: ${liveMax}`
                          : `Stock disponible : ${liveMax}`}
                      </p>
                    )
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex h-10 items-center rounded-full border border-[#E5E5E7] bg-[#F5F5F7] px-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.variantName, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white"
                      aria-label="Decrease"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= liveMax}
                      onClick={() => updateQuantity(item.productId, item.variantName, item.quantity + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                      aria-label="Increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-end min-w-[100px]">
                    <p className="text-sm font-bold text-[#1D1D1F]">
                      {formatDzd(livePrice * item.quantity, locale)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.variantName)}
                    className="rounded-full p-2 text-[#6E6E73] hover:bg-red-50 hover:text-red-600 transition-colors"
                    aria-label={t.cart.remove}
                    title={t.cart.remove}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <Link
            href="/shop"
            className="inline-flex items-center text-sm font-medium text-[#0071E3] hover:underline pt-2"
          >
            ← {t.cart.continueShopping}
          </Link>
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-[#E5E5E7] bg-[#FAFAFA] p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#1D1D1F]">{t.checkout.orderSummary}</h2>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73]">{t.cart.subtotal}</span>
                <span className="font-semibold text-[#1D1D1F]">
                  {formatDzd(effectiveSubtotal, locale)}
                </span>
              </div>

              {wilayas.length > 0 && (
                <div className="space-y-1.5 border-y border-[#E5E5E7] py-3">
                  <label className="block text-xs font-medium text-[#6E6E73]">
                    {t.cart.estimateByWilaya}
                  </label>
                  <select
                    value={selectedWilaya}
                    onChange={(e) => setSelectedWilaya(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] bg-white px-3 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:outline-none"
                  >
                    {wilayas.map((w) => (
                      <option key={w.wilayaCode} value={w.wilayaCode}>
                        {w.wilayaCode} - {pickLocalized(w.wilayaNameFr, w.wilayaNameAr, locale)} (
                        {formatDzd(w.feeDzd, locale)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73]">{t.cart.deliveryEstimate}</span>
                <span className="font-semibold text-[#1D1D1F]">
                  {formatDzd(deliveryFee, locale)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E5E7] pt-3 text-base font-bold text-[#1D1D1F]">
                <span>{t.cart.total}</span>
                <span>{formatDzd(effectiveSubtotal + deliveryFee, locale)}</span>
              </div>
            </div>

            <Link
              href={hasStockIssues ? '#' : '/checkout'}
              aria-disabled={hasStockIssues}
              onClick={(e) => {
                if (hasStockIssues) e.preventDefault();
              }}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
                hasStockIssues
                  ? 'cursor-not-allowed bg-[#E5E5E7] text-[#6E6E73]'
                  : 'bg-[#0071E3] text-white hover:bg-[#0077ED]'
              }`}
            >
              <span>{t.cart.checkoutCta}</span>
              <Arrow className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
