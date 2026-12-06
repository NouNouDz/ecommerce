'use client';

import {
  ApiError,
  formatDzd,
  ORDER_STATUS_META,
  pickLocalized,
  type OrderDTO,
} from '@store/shared';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Mail,
  Phone,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { CibEdahabiaLogos, Satim3020Logo } from '@/components/CibEdahabiaLogos';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';
import { apiClient, resolveImageUrl } from '@/lib/api';
import { buildMobileAppDeepLink } from '@/lib/mobileDeepLink';

function PaymentReturnContent() {
  const searchParams = useSearchParams();
  const { locale, setLocale, t } = useLanguage();
  const { clearCart } = useCart();
  const storeConfig = useStoreConfig();

  const satimOrderId = searchParams.get('orderId') || searchParams.get('mdOrder') || '';
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [satimMessage, setSatimMessage] = useState('');
  const [error, setError] = useState('');

  const [recipientEmail, setRecipientEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!satimOrderId) {
      setError(
        locale === 'ar'
          ? 'معرّف المعاملة مفقود في رابط العودة.'
          : 'Identifiant de transaction manquant dans l’URL de retour.',
      );
      setLoading(false);
      return;
    }

    let active = true;
    apiClient
      .confirmSatimOrder(satimOrderId, locale)
      .then((res) => {
        if (!active) return;
        if (res.order.locale && (res.order.locale === 'fr' || res.order.locale === 'ar')) {
          setLocale(res.order.locale);
        }
        setPaid(res.paid);
        setOrder(res.order);
        setSatimMessage(res.satimMessage);
        if (res.paid) {
          clearCart();
        }
        if (res.order.source === 'mobile' && typeof window !== 'undefined') {
          const txId =
            res.order.satimReceipt?.orderId || res.order.satimOrderId || satimOrderId;
          const deepLinkUrl = buildMobileAppDeepLink(
            txId ? { screen: 'verify', orderId: txId } : { screen: 'checkout' },
          );
          window.location.href = deepLinkUrl;
        }
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Impossible de vérifier le paiement.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [satimOrderId]);

  const isAr = locale === 'ar';

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail.trim() || !satimOrderId) return;
    setSendingEmail(true);
    setEmailFeedback(null);
    try {
      const res = await apiClient.emailSatimReceipt(satimOrderId, recipientEmail.trim(), locale);
      setEmailFeedback({ ok: true, text: res.message });
      setRecipientEmail('');
    } catch (err) {
      setEmailFeedback({
        ok: false,
        text:
          err instanceof ApiError
            ? err.message
            : isAr
              ? 'تعذر إرسال البريد الإلكتروني.'
              : 'Impossible d’envoyer le reçu par e-mail.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#0071E3] border-t-transparent" />
        <p className="text-sm font-medium text-[#6E6E73]">
          {isAr
            ? 'جاري التحقق من حالة الدفع...'
            : 'Vérification sécurisée de votre paiement en cours...'}
        </p>
      </div>
    );
  }

  if (error || !order || !paid) {
    const isMobileOrder = order?.source === 'mobile';
    return (
      <div className="mx-auto max-w-xl px-4 py-16 space-y-6">
        <div className="rounded-3xl border border-red-200 bg-red-50/70 p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-12 w-12 text-red-600" />
          <h1 className="text-2xl font-bold text-[#1D1D1F]">
            {isAr ? 'لم يكتمل الدفع الإلكتروني' : 'Paiement non accepté'}
          </h1>
          <p className="text-sm font-medium text-[#1D1D1F]">
            {error ||
              satimMessage ||
              order?.satimReceipt?.respCodeDesc ||
              order?.satimReceipt?.actionCodeDescription ||
              (isAr
                ? 'تم رفض المعاملة أو إلغاؤها من بوابة الدفع.'
                : 'Votre transaction a été refusée.')}
          </p>

          <div className="flex items-center justify-center gap-3 rounded-2xl border border-red-200 bg-white px-4 py-3 text-xs font-semibold text-[#1D1D1F]">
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
                href={buildMobileAppDeepLink({ screen: 'checkout' })}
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
                  {isAr ? 'إعادة المحاولة' : 'Retour au paiement'}
                </Link>
                <Link
                  href="/cart"
                  className="rounded-full border border-[#E5E5E7] bg-white px-6 py-2.5 text-sm font-semibold text-[#1D1D1F]"
                >
                  {t.nav.cart}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.orderStatus];
  const isMobileOrder = order.source === 'mobile';
  const receipt = order.satimReceipt;
  const txOrderId = receipt?.orderId || order.satimOrderId || satimOrderId;
  const appVerifyUrl = buildMobileAppDeepLink({ screen: 'verify', orderId: txOrderId });
  const respDesc =
    receipt?.respCodeDesc || receipt?.actionCodeDescription || satimMessage;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Status Banner */}
      <div className="rounded-3xl border border-[#E5E5E7] bg-[#F5F5F7] p-6 sm:p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-[#1D1D1F]">
          {isAr ? 'تم قبول الدفع وتأكيد الطلب' : 'Paiement accepté et commande confirmée'}
        </h1>
        <p className="mt-2 text-sm font-medium text-[#1D1D1F]">{respDesc}</p>

        <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 border border-[#E5E5E7]">
          <span className="text-xs uppercase tracking-wider text-[#6E6E73]">
            {t.order.orderNumber}
          </span>
          <span className="font-mono text-base font-bold text-[#1D1D1F]" dir="ltr">
            {order.orderNumber}
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
            {pickLocalized(statusMeta.labelFr, statusMeta.labelAr, locale)}
          </span>
        </div>

        {isMobileOrder && (
          <div className="mt-5 print:hidden">
            <a
              href={appVerifyUrl}
              className="inline-flex items-center justify-center rounded-full bg-[#0071E3] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0077ED]"
            >
              {isAr ? 'العودة إلى التطبيق' : 'Retourner dans l’application'}
            </a>
          </div>
        )}
      </div>

      {/* SATIM Official Receipt Card */}
      <div className="rounded-2xl border border-[#E5E5E7] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E7] pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-[#0071E3]" />
            <h2 className="text-base font-bold text-[#1D1D1F]">
              {isAr
                ? 'وصل الدفع الإلكتروني'
                : 'Reçu de paiement électronique'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E7] px-3.5 py-1.5 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAr ? 'طباعة الوصل' : 'Imprimer'}</span>
            </button>
            <a
              href={apiClient.getSatimReceiptPdfUrl(txOrderId, locale)}
              download={`recu-${order.orderNumber}.pdf`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-black"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isAr ? 'تحميل PDF' : 'Télécharger PDF'}</span>
            </a>
          </div>
        </div>

        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'رسالة الاستجابة (respCode_desc)' : 'Réponse de la transaction (respCode_desc)'}
            </span>
            <p className="font-semibold text-[#1D1D1F]">{respDesc}</p>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'معرّف المعاملة (orderId)' : 'Identifiant de transaction (orderId)'}
            </span>
            <p className="font-mono font-semibold text-[#1D1D1F]" dir="ltr">
              {txOrderId}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'رقم الطلب (orderNumber)' : 'Numéro de commande (orderNumber)'}
            </span>
            <p className="font-mono font-semibold text-[#1D1D1F]" dir="ltr">
              {order.orderNumber}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'رقم التفويض (approvalCode)' : 'Numéro d’autorisation (approvalCode)'}
            </span>
            <p className="font-mono font-semibold text-[#1D1D1F]" dir="ltr">
              {receipt?.approvalCode || '-'}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'تاريخ وتوقيت المعاملة' : 'Date et heure de la transaction'}
            </span>
            <p className="font-medium text-[#1D1D1F]" dir="ltr">
              {new Intl.DateTimeFormat('fr-FR', {
                timeZone: 'Africa/Algiers',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              }).format(new Date(receipt?.verifiedAt || order.updatedAt))}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'وسيلة الدفع' : 'Mode de paiement'}
            </span>
            <div className="mt-0.5 flex items-center gap-2 font-semibold text-[#1D1D1F]">
              <span>{isAr ? 'بطاقة CIB / الذهبية' : 'Carte CIB / EDAHABIA'}</span>
              <CibEdahabiaLogos compact />
            </div>
          </div>
          <div>
            <span className="text-xs text-[#6E6E73]">
              {isAr ? 'مبلغ الدفع' : 'Montant du paiement'}
            </span>
            <p className="font-mono text-lg font-extrabold text-[#1D1D1F]" dir="ltr">
              {order.totalDzd.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD
            </p>
          </div>
        </div>

        {/* Email PDF Receipt to Third-Party Email */}
        <form
          onSubmit={handleSendEmail}
          className="rounded-2xl border border-[#E5E5E7] bg-[#FAFAFA] p-4 space-y-2.5 print:hidden"
        >
          <label className="block text-xs font-semibold text-[#1D1D1F]">
            {isAr
              ? 'إرسال وصل الدفع بصيغة PDF إلى بريد إلكتروني'
              : 'Envoyer le reçu de paiement (PDF) par e-mail'}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="email"
              dir="ltr"
              required
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="client@exemple.dz"
              className="h-10 flex-1 min-w-[200px] rounded-xl border border-[#E5E5E7] bg-white px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingEmail}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0071E3] px-5 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {sendingEmail
                  ? isAr
                    ? 'جاري الإرسال...'
                    : 'Envoi...'
                  : isAr
                    ? 'إرسال PDF'
                    : 'Envoyer par e-mail'}
              </span>
            </button>
          </div>
          {emailFeedback && (
            <p
              className={`text-xs font-medium ${
                emailFeedback.ok ? 'text-emerald-700' : 'text-red-600'
              }`}
            >
              {emailFeedback.text}
            </p>
          )}
        </form>

        {/* 3020 Helpline */}
        <div className="flex items-center gap-3 rounded-xl bg-[#F5F5F7] p-3.5 text-xs font-semibold text-[#1D1D1F]">
          <Satim3020Logo compact />
          <p>
            {isAr
              ? 'في حالة وجود مشكلة في الدفع، يرجى الاتصال بالرقم الأخضر : 3020'
              : 'En cas de problème de paiement, veuillez contacter le numéro vert : 3020'}
          </p>
        </div>
      </div>

      {/* Ordered Products */}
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

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-[#E5E5E7] bg-[#FAFAFA] p-5 text-sm print:hidden">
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
        {isMobileOrder ? (
          <a
            href={appVerifyUrl}
            className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-black"
          >
            {isAr ? 'العودة إلى التطبيق' : 'Ouvrir dans l’application'}
          </a>
        ) : (
          <Link
            href="/"
            className="rounded-full bg-[#1D1D1F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-black"
          >
            {t.order.backHome}
          </Link>
        )}
      </div>
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-12 text-center text-sm">...</div>}>
      <PaymentReturnContent />
    </Suspense>
  );
}
