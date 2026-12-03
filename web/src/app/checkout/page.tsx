'use client';

import {
  ApiError,
  formatDzd,
  pickLocalized,
  validateCheckoutFields,
  type CaptchaChallengeDTO,
  type DeliveryWilayaDTO,
  type PaymentMethod,
} from '@store/shared';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { CibEdahabiaLogos } from '@/components/CibEdahabiaLogos';
import { OnlinePaymentTermsBox } from '@/components/OnlinePaymentTermsBox';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

export default function CheckoutPage() {
  const { locale, t } = useLanguage();
  const { items, subtotalDzd, clearCart, toCartInputs } = useCart();
  const storeConfig = useStoreConfig();
  const router = useRouter();

  const [wilayas, setWilayas] = useState<DeliveryWilayaDTO[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [commune, setCommune] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [captcha, setCaptcha] = useState<CaptchaChallengeDTO | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCaptcha = useCallback(() => {
    setCaptchaLoading(true);
    apiClient
      .getCaptcha()
      .then((res) => {
        setCaptcha(res);
        setCaptchaAnswer('');
      })
      .catch(() => {})
      .finally(() => setCaptchaLoading(false));
  }, []);

  useEffect(() => {
    loadCaptcha();
    apiClient
      .getDeliveryWilayas()
      .then((data) => {
        setWilayas(data);
        const defaultW = data.find((w) => w.wilayaCode === '16') || data[0];
        if (defaultW) {
          setWilayaCode(defaultW.wilayaCode);
          setCommune(defaultW.communes[0]?.nameFr || '');
        }
      })
      .catch(() => {});
  }, [loadCaptcha]);

  const selectedWilaya = wilayas.find((w) => w.wilayaCode === wilayaCode);
  const communes = selectedWilaya?.communes || [];
  const deliveryFeeDzd = selectedWilaya?.feeDzd ?? 0;
  const totalDzd = subtotalDzd + deliveryFeeDzd;
  const satimEnabled = storeConfig.paymentMethods.satim.enabled;
  const isAr = locale === 'ar';

  const handleWilayaChange = (nextCode: string) => {
    setWilayaCode(nextCode);
    const nextWilaya = wilayas.find((w) => w.wilayaCode === nextCode);
    setCommune(nextWilaya?.communes[0]?.nameFr || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validationIssues = validateCheckoutFields({
      customerName,
      phone,
      wilayaCode,
      commune,
      address,
      paymentMethod,
      itemsCount: items.length,
    });

    const nextErrors: Record<string, string> = {};
    for (const issue of validationIssues) {
      const msg =
        t.checkout.errors[issue.code as keyof typeof t.checkout.errors] || 'Champ invalide';
      nextErrors[issue.field] = msg;
    }

    if (!acceptedTerms) {
      nextErrors.acceptedTerms = isAr
        ? 'يرجى الموافقة على الشروط العامة للاستخدام والبيع والدفع الإلكتروني.'
        : 'Veuillez accepter les conditions générales d’utilisation, de vente et de paiement en ligne.';
    }

    if (paymentMethod === 'satim' && (!captcha || captchaAnswer.trim().length < 4)) {
      nextErrors.captcha = isAr
        ? 'يرجى إدخال رمز التحقق الظاهر في الصورة.'
        : 'Veuillez recopier le code de sécurité Captcha.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError(
        Object.values(nextErrors)[0] ||
          (isAr ? 'يرجى التحقق من الحقول المطلوبة.' : 'Veuillez vérifier les champs obligatoires.'),
      );
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await apiClient.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        wilayaCode,
        commune,
        address: address.trim(),
        deliveryInstructions: deliveryInstructions.trim() || undefined,
        paymentMethod,
        locale,
        acceptedTerms,
        captchaToken: captcha?.token,
        captchaAnswer: captchaAnswer.trim(),
        items: toCartInputs(),
      });

      if (result.redirectUrl) {
        // Redirect customer directly to SATIM hosted payment page (independent browser page)
        window.location.assign(result.redirectUrl);
        return;
      }

      clearCart();
      const tokenParam = result.order.receiptToken
        ? `?token=${encodeURIComponent(result.order.receiptToken)}`
        : '';
      router.push(`/order/${encodeURIComponent(result.order.orderNumber)}${tokenParam}`);
    } catch (err) {
      if (paymentMethod === 'satim') {
        loadCaptcha();
      }
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          isAr
            ? 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.'
            : 'Impossible de finaliser la commande. Veuillez réessayer.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{t.cart.emptyTitle}</h1>
        <Link
          href="/shop"
          className="mt-4 inline-flex rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.cart.browseShop}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">
          {t.checkout.title}
        </h1>
        <p className="mt-1 text-sm text-[#6E6E73]">{t.checkout.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[#E5E5E7] bg-white p-6 space-y-5">
            <h2 className="text-lg font-semibold text-[#1D1D1F]">{t.checkout.customerInfo}</h2>

            {submitError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                  {t.checkout.fullName} *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.checkout.fullNamePlaceholder}
                  className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.customerName}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                  {t.checkout.phone} *
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.checkout.phonePlaceholder}
                  className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#6E6E73]">{t.checkout.phoneHint}</p>
                {fieldErrors.phone && (
                  <p className="mt-0.5 text-xs text-red-600">{fieldErrors.phone}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                  {t.checkout.wilaya} *
                </label>
                <select
                  value={wilayaCode}
                  onChange={(e) => handleWilayaChange(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E5E5E7] bg-white px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
                >
                  {wilayas.map((w) => (
                    <option key={w.wilayaCode} value={w.wilayaCode}>
                      {w.wilayaCode} - {pickLocalized(w.wilayaNameFr, w.wilayaNameAr, locale)}
                    </option>
                  ))}
                </select>
                {fieldErrors.wilayaCode && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.wilayaCode}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                  {t.checkout.commune} *
                </label>
                <select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E5E5E7] bg-white px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
                >
                  <option value="">{t.checkout.selectCommune}</option>
                  {communes.map((c) => (
                    <option key={c.nameFr} value={c.nameFr}>
                      {pickLocalized(c.nameFr, c.nameAr, locale)}
                    </option>
                  ))}
                </select>
                {fieldErrors.commune && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.commune}</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                {t.checkout.address} *
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.checkout.addressPlaceholder}
                className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
              />
              {fieldErrors.address && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.address}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1D1D1F]">
                {t.checkout.instructions}
              </label>
              <textarea
                rows={2}
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder={t.checkout.instructionsPlaceholder}
                className="w-full rounded-xl border border-[#E5E5E7] p-3 text-sm focus:border-[#0071E3] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Options */}
          <div className="rounded-3xl border border-[#E5E5E7] bg-white p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#1D1D1F]">{t.checkout.paymentMethod}</h2>

            <label
              className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                paymentMethod === 'cod'
                  ? 'border-[#0071E3] bg-[#0071E3]/[0.03]'
                  : 'border-[#E5E5E7]'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="mt-1 accent-[#0071E3]"
              />
              <Banknote className="h-5 w-5 text-[#0071E3] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1D1D1F]">{t.checkout.codTitle}</p>
                <p className="mt-0.5 text-xs text-[#6E6E73]">{t.checkout.codDesc}</p>
              </div>
            </label>

            <div
              className={`flex items-start justify-between gap-3.5 rounded-2xl border p-4 transition-colors ${
                !satimEnabled
                  ? 'cursor-not-allowed border-[#E5E5E7] bg-[#FAFAFA] opacity-70'
                  : paymentMethod === 'satim'
                    ? 'cursor-pointer border-[#0071E3] bg-[#0071E3]/[0.03]'
                    : 'cursor-pointer border-[#E5E5E7]'
              }`}
              onClick={() => satimEnabled && setPaymentMethod('satim')}
            >
              <div className="flex items-start gap-3.5">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="satim"
                  disabled={!satimEnabled}
                  checked={paymentMethod === 'satim'}
                  onChange={() => satimEnabled && setPaymentMethod('satim')}
                  className="mt-1 accent-[#0071E3]"
                />
                <CreditCard className="h-5 w-5 text-[#0071E3] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F]">{t.checkout.satimTitle}</p>
                  <p className="mt-0.5 text-xs text-[#6E6E73]">
                    {isAr
                      ? storeConfig.paymentMethods.satim.statusNoteAr
                      : storeConfig.paymentMethods.satim.statusNoteFr}
                  </p>
                </div>
              </div>
              <CibEdahabiaLogos compact />
            </div>
          </div>
        </div>

        {/* Order Summary, Highlighted Total, Terms, Captcha, Payment Button */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-[#E5E5E7] bg-[#FAFAFA] p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#1D1D1F]">{t.checkout.orderSummary}</h2>

            <div className="max-h-60 space-y-3 overflow-y-auto pe-1">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantName || 'std'}`}
                  className="flex items-center gap-3 border-b border-[#E5E5E7] pb-3 last:border-b-0"
                >
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={pickLocalized(item.nameFr, item.nameAr, locale)}
                    className="h-12 w-12 rounded-xl bg-white p-1 object-contain border border-[#E5E5E7]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1D1D1F]">
                      {pickLocalized(item.nameFr, item.nameAr, locale)}
                    </p>
                    <p className="text-xs text-[#6E6E73]">
                      {item.variantName ? `${item.variantName} · ` : ''}× {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#1D1D1F] shrink-0">
                    {formatDzd(item.priceDzd * item.quantity, locale)}
                  </span>
                </div>
              ))}
            </div>

            {selectedWilaya && (
              <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-xs text-[#6E6E73] border border-[#E5E5E7]">
                <Truck className="h-4 w-4 text-[#0071E3] shrink-0" />
                <span>
                  {t.checkout.deliveryDelay} ({pickLocalized(selectedWilaya.wilayaNameFr, selectedWilaya.wilayaNameAr, locale)}):{' '}
                  <strong className="text-[#1D1D1F]">
                    {selectedWilaya.estimatedDaysMin}–{selectedWilaya.estimatedDaysMax} {t.checkout.days}
                  </strong>
                </span>
              </div>
            )}

            <div className="space-y-2 border-t border-[#E5E5E7] pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">{t.cart.subtotal}</span>
                <span className="font-medium">{formatDzd(subtotalDzd, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">{t.cart.deliveryEstimate}</span>
                <span className="font-medium">{formatDzd(deliveryFeeDzd, locale)}</span>
              </div>
            </div>

            {/* Highlighted Total Amount Box (SATIM Requirement) */}
            <div className="rounded-2xl border-2 border-[#1D1D1F] bg-white px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
                {isAr ? 'المبلغ الإجمالي للدفع' : 'Montant total à payer'}
              </p>
              <p
                className="mt-1 font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D1D1F]"
                dir="ltr"
              >
                {totalDzd.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD
              </p>
            </div>

            {/* Required Sales & Online Payment Terms right before payment */}
            <OnlinePaymentTermsBox
              locale={locale}
              accepted={acceptedTerms}
              onToggleAccepted={setAcceptedTerms}
              error={fieldErrors.acceptedTerms}
            />

            {/* Anti-Bot CAPTCHA on the page containing the SATIM payment button */}
            <div className="rounded-2xl border border-[#E5E5E7] bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D1D1F]">
                  <ShieldCheck className="h-4 w-4 text-[#0071E3]" />
                  <span>
                    {isAr ? 'التحقق الأمني ضد الروبوتات (Captcha)' : 'Vérification anti-robot (Captcha)'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={loadCaptcha}
                  disabled={captchaLoading}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0071E3] hover:underline"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${captchaLoading ? 'animate-spin' : ''}`} />
                  <span>{isAr ? 'تحديث' : 'Actualiser'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {captcha?.imageDataUri ? (
                  <img
                    src={captcha.imageDataUri}
                    alt="Captcha"
                    className="h-14 w-44 rounded-xl border border-[#E5E5E7] bg-[#F5F5F7] object-contain"
                  />
                ) : (
                  <div className="h-14 w-44 animate-pulse rounded-xl bg-[#F5F5F7]" />
                )}

                <input
                  type="text"
                  dir="ltr"
                  autoCapitalize="characters"
                  autoComplete="off"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value.toUpperCase())}
                  placeholder={isAr ? 'أدخل الرمز' : 'Saisir le code'}
                  className="h-12 flex-1 min-w-[120px] rounded-xl border border-[#E5E5E7] px-3.5 font-mono text-base font-bold uppercase tracking-widest focus:border-[#0071E3] focus:outline-none"
                />
              </div>
              {fieldErrors.captcha && (
                <p className="text-xs font-medium text-red-600">{fieldErrors.captcha}</p>
              )}
            </div>

            {submitError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {submitError}
              </div>
            )}

            {paymentMethod === 'satim' ? (
              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-14 w-full flex-wrap items-center justify-center gap-3 rounded-full bg-[#0055A5] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#004488] disabled:opacity-50 transition-colors"
              >
                <CibEdahabiaLogos compact />
                <span>
                  {submitting
                    ? t.checkout.placingOrder
                    : isAr
                      ? 'الدفع ببطاقة CIB / الذهبية'
                      : 'Payer par carte CIB / EDAHABIA'}
                </span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] text-sm font-semibold text-white hover:bg-black disabled:opacity-50 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? t.checkout.placingOrder : t.checkout.confirmOrder}</span>
              </button>
            )}

            <div className="flex items-center gap-2 pt-1 text-[11px] leading-relaxed text-[#6E6E73]">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isAr
                  ? 'اتصال مشفّر SSL — معالجة الدفع الإلكتروني عبر البوابة الآمنة لبطاقات CIB / الذهبية.'
                  : 'Connexion chiffrée SSL — paiement traité sur l’interface sécurisée CIB / EDAHABIA.'}
              </span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
