'use client';

import {
  formatDzd,
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  pickLocalized,
  type OrderDTO,
} from '@store/shared';
import { CheckCircle2, Mail, MapPin, Phone, Truck } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

function OrderConfirmationContent() {
  const params = useParams<{ orderNumber: string }>();
  const searchParams = useSearchParams();
  const { locale, t } = useLanguage();
  const storeConfig = useStoreConfig();

  const orderNumber = params?.orderNumber || '';
  const token = searchParams.get('token') || '';
  const phoneFromQuery = searchParams.get('phone') || '';

  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [phoneInput, setPhoneInput] = useState(phoneFromQuery);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrder = (phone?: string) => {
    if (!orderNumber) return;
    setLoading(true);
    setError('');
    apiClient
      .getOrder(orderNumber, {
        token: token || undefined,
        phone: phone || undefined,
      })
      .then((res) => {
        setOrder(res);
        setNeedsVerification(false);
      })
      .catch((err: any) => {
        if (err?.status === 403) {
          setNeedsVerification(true);
        } else {
          setError(err?.message || 'Commande introuvable');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder(phoneFromQuery || undefined);
  }, [orderNumber, token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="h-64 animate-pulse rounded-3xl bg-[#F5F5F7]" />
      </div>
    );
  }

  if (needsVerification && !order) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-[#E5E5E7] bg-white p-6 space-y-4">
          <h1 className="text-xl font-bold">{t.order.trackTitle}</h1>
          <p className="text-xs text-[#6E6E73]">{orderNumber}</p>
          <p className="text-sm text-[#6E6E73]">{t.order.trackPrompt}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOrder(phoneInput);
            }}
            className="space-y-3"
          >
            <input
              type="tel"
              dir="ltr"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0550 12 34 56"
              className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
            />
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-[#1D1D1F] text-sm font-semibold text-white"
            >
              {t.order.trackButton}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold text-red-600">{error || 'Commande introuvable'}</h1>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.order.backHome}
        </Link>
      </div>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.orderStatus];
  const payMethodMeta = PAYMENT_METHOD_META[order.paymentMethod];
  const payStatusMeta = PAYMENT_STATUS_META[order.paymentStatus];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-3xl border border-[#E5E5E7] bg-[#F5F5F7] p-6 sm:p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-[#1D1D1F]">{t.order.title}</h1>
        <p className="mt-1.5 text-sm text-[#6E6E73]">{t.order.subtitle}</p>

        <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 border border-[#E5E5E7]">
          <span className="text-xs uppercase tracking-wider text-[#6E6E73]">
            {t.order.orderNumber}
          </span>
          <span className="font-mono text-base font-bold text-[#1D1D1F]" dir="ltr">
            {order.orderNumber}
          </span>
          <span className="rounded-full bg-[#0071E3]/10 px-3 py-0.5 text-xs font-semibold text-[#0071E3]">
            {pickLocalized(statusMeta.labelFr, statusMeta.labelAr, locale)}
          </span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2.5 text-sm">
          <h2 className="font-semibold text-[#1D1D1F]">{t.order.customerDetails}</h2>
          <p className="text-[#1D1D1F] font-medium">{order.customerName}</p>
          <p className="flex items-center gap-2 text-[#6E6E73]">
            <Phone className="h-4 w-4 text-[#0071E3]" />
            <span dir="ltr">{order.phone}</span>
          </p>
          <p className="text-xs text-[#6E6E73]">
            {t.order.paymentMethod}:{' '}
            <span className="font-medium text-[#1D1D1F]">
              {pickLocalized(payMethodMeta.labelFr, payMethodMeta.labelAr, locale)}
            </span>
          </p>
          <p className="text-xs text-[#6E6E73]">
            {t.order.paymentStatus}:{' '}
            <span className="font-medium text-[#1D1D1F]">
              {pickLocalized(payStatusMeta.labelFr, payStatusMeta.labelAr, locale)}
            </span>
          </p>
          {order.satimReceipt?.approvalCode && (
            <p className="text-xs text-[#6E6E73]">
              {locale === 'ar' ? 'رمز التفويض :' : 'Code d’autorisation :'}{' '}
              <span className="font-mono font-medium">{order.satimReceipt.approvalCode}</span>
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2.5 text-sm">
          <h2 className="font-semibold text-[#1D1D1F]">{t.order.deliveryDetails}</h2>
          <p className="flex items-start gap-2 text-[#1D1D1F]">
            <Truck className="h-4 w-4 mt-0.5 text-[#0071E3] shrink-0" />
            <span>
              {order.wilayaCode} - {pickLocalized(order.wilayaNameFr, order.wilayaNameAr, locale)},{' '}
              {order.commune}
            </span>
          </p>
          <p className="flex items-start gap-2 text-[#6E6E73]">
            <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{order.address}</span>
          </p>
          {order.deliveryInstructions && (
            <p className="rounded-xl bg-[#F5F5F7] px-3 py-2 text-xs text-[#6E6E73]">
              {order.deliveryInstructions}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 sm:p-6">
        <h2 className="mb-4 text-base font-semibold text-[#1D1D1F]">{t.order.orderedProducts}</h2>
        <div className="divide-y divide-[#E5E5E7]">
          {order.items.map((item, idx) => (
            <div key={`${item.productId}-${idx}`} className="flex items-center gap-4 py-3">
              <img
                src={resolveImageUrl(item.productImage)}
                alt={pickLocalized(item.productNameFr, item.productNameAr, locale)}
                className="h-14 w-14 rounded-xl bg-[#F5F5F7] p-1 object-contain"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm text-[#1D1D1F]">
                  {pickLocalized(item.productNameFr, item.productNameAr, locale)}
                </p>
                <p className="text-xs text-[#6E6E73]">
                  {item.variantName ? `${item.variantName} · ` : ''}
                  {formatDzd(item.unitPriceDzd, locale)} × {item.quantity}
                </p>
              </div>
              <span className="font-semibold text-sm text-[#1D1D1F]">
                {formatDzd(item.lineTotalDzd, locale)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 border-t border-[#E5E5E7] pt-4 text-sm">
          <div className="flex justify-between text-[#6E6E73]">
            <span>{t.cart.subtotal}</span>
            <span>{formatDzd(order.subtotalDzd, locale)}</span>
          </div>
          <div className="flex justify-between text-[#6E6E73]">
            <span>{t.cart.deliveryEstimate}</span>
            <span>{formatDzd(order.deliveryFeeDzd, locale)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E5E5E7] pt-2 text-base font-bold text-[#1D1D1F]">
            <span>{t.cart.total}</span>
            <span>{formatDzd(order.totalDzd, locale)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-[#E5E5E7] bg-[#FAFAFA] p-5 text-sm">
        <div className="space-y-1">
          <p className="font-semibold text-[#1D1D1F]">{t.order.contactHelp}</p>
          <div className="flex flex-wrap gap-4 text-xs text-[#6E6E73]">
            <span className="inline-flex items-center gap-1" dir="ltr">
              <Phone className="h-3.5 w-3.5" /> {storeConfig.phone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" /> {storeConfig.email}
            </span>
          </div>
        </div>
        <Link
          href="/"
          className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-black"
        >
          {t.order.backHome}
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-8 text-sm text-[#6E6E73]">...</div>}>
      <OrderConfirmationContent />
    </Suspense>
  );
}
