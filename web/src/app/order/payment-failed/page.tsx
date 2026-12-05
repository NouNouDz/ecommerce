'use client';

import { XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { Satim3020Logo } from '@/components/CibEdahabiaLogos';
import { useLanguage } from '@/context/LanguageContext';
import { apiClient } from '@/lib/api';

function PaymentFailedContent() {
  const searchParams = useSearchParams();
  const { locale, setLocale, t } = useLanguage();

  const satimOrderId = searchParams.get('orderId') || searchParams.get('mdOrder') || '';
  const [loading, setLoading] = useState(Boolean(satimOrderId));
  const [message, setMessage] = useState('');
  const [isMobileOrder, setIsMobileOrder] = useState(false);

  useEffect(() => {
    if (!satimOrderId) return;
    let active = true;
    apiClient
      .confirmSatimOrder(satimOrderId, locale)
      .then((res) => {
        if (!active) return;
        if (res.order.locale && (res.order.locale === 'fr' || res.order.locale === 'ar')) {
          setLocale(res.order.locale);
        }
        setMessage(
          res.satimMessage ||
            res.order.satimReceipt?.respCodeDesc ||
            res.order.satimReceipt?.actionCodeDescription ||
            '',
        );
        if (res.order.source === 'mobile') {
          setIsMobileOrder(true);
          if (typeof window !== 'undefined') {
            const txId =
              res.order.satimReceipt?.orderId || res.order.satimOrderId || satimOrderId;
            const rnWebView = (
              window as unknown as {
                ReactNativeWebView?: { postMessage: (msg: string) => void };
              }
            ).ReactNativeWebView;
            if (rnWebView) {
              rnWebView.postMessage(
                JSON.stringify({ type: 'SATIM_CALLBACK', paid: false, orderId: txId }),
              );
            } else {
              window.location.href = `gsfsimou://order/satim-verify?orderId=${encodeURIComponent(txId)}`;
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [satimOrderId]);

  const isAr = locale === 'ar';

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-3xl border border-red-200 bg-white p-8 text-center space-y-4 shadow-sm">
        <XCircle className="mx-auto h-12 w-12 text-red-600" />
        <h1 className="text-2xl font-bold text-[#1D1D1F]">
          {isAr ? 'فشل أو رفض الدفع الإلكتروني' : 'Paiement refusé ou annulé'}
        </h1>
        {loading ? (
          <p className="text-sm text-[#6E6E73]">
            {isAr ? 'جاري التحقق من حالة المعاملة...' : 'Vérification du statut de la transaction...'}
          </p>
        ) : (
          <p className="text-sm font-medium text-[#1D1D1F]">
            {message ||
              (isAr
                ? 'تم رفض أو إلغاء معاملتك. لم يتم خصم أي مبلغ.'
                : 'Votre transaction a été refusée ou annulée.')}
          </p>
        )}

        <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E5E5E7] bg-[#F5F5F7] px-4 py-3 text-xs font-semibold text-[#1D1D1F]">
          <Satim3020Logo compact />
          <span>
            {isAr
              ? 'في حالة وجود مشكلة في الدفع، يرجى الاتصال بالرقم الأخضر : 3020'
              : 'En cas de problème de paiement, veuillez contacter le numéro vert : 3020'}
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {isMobileOrder ? (
            <a
              href="gsfsimou://checkout"
              className="rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-black"
            >
              {isAr ? 'العودة إلى الدفع في التطبيق' : 'Retour au checkout (Application)'}
            </a>
          ) : (
            <>
              <Link
                href="/checkout"
                className="rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-black"
              >
                {isAr ? 'العودة إلى الدفع' : 'Retour au checkout'}
              </Link>
              <Link
                href="/shop"
                className="rounded-full border border-[#E5E5E7] px-6 py-2.5 text-sm font-semibold text-[#1D1D1F]"
              >
                {t.nav.shop}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl p-12 text-center text-sm">...</div>}>
      <PaymentFailedContent />
    </Suspense>
  );
}
