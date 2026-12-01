'use client';

import type { Locale } from '@store/shared';
import Link from 'next/link';
import React from 'react';

export function OnlinePaymentTermsBox({
  locale,
  accepted,
  onToggleAccepted,
  error,
}: {
  locale: Locale;
  accepted: boolean;
  onToggleAccepted: (next: boolean) => void;
  error?: string;
}) {
  const isAr = locale === 'ar';

  return (
    <div className="rounded-2xl border border-[#E5E5E7] bg-white p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F]">
          {isAr
            ? 'الشروط العامة للبيع والدفع الإلكتروني (CIB / الذهبية)'
            : 'Conditions générales de vente et de paiement en ligne (CIB / EDAHABIA)'}
        </h3>
        <Link href="/terms" target="_blank" className="text-[11px] font-semibold text-[#0071E3] hover:underline shrink-0">
          {isAr ? 'اقرأ النص الكامل' : 'Lire tout'}
        </Link>
      </div>

      <div className="max-h-36 overflow-y-auto rounded-xl border border-[#E5E5E7] bg-[#FAFAFA] p-3 text-xs leading-relaxed text-[#6E6E73] space-y-2">
        {isAr ? (
          <>
            <p>
              <strong className="text-[#1D1D1F]">1. شروط بيع المنتجات:</strong> جميع المنتجات المعروضة هي سلع إلكترونية مادية أصلية مسعرة بالدينار الجزائري (DZD) شاملة لرسوم التوصيل المحددة حسب الولاية قبل التأكيد.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">2. شروط الدفع الإلكتروني عبر SATIM:</strong> تتم معالجة الدفع ببطاقة CIB أو البطاقة الذهبية حصرياً عبر منصة الدفع الآمنة والمعتمدة لدى SATIM بنظام الحماية المصرفية. لا يقوم المتجر بحفظ أرقام بطاقتك أو رمزك السري.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">3. تأكيد العملية والدعم:</strong> يتم تأكيد الطلب فور مصادقة البنك على المعاملة وإصدار وصل الدفع الإلكتروني. لأي إشكال يتعلق بالدفع الإلكتروني، يمكنكم الاتصال بالرقم الأخضر لمركز SATIM: 3020.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong className="text-[#1D1D1F]">1. Conditions de vente des produits :</strong> Les produits commandés sont des biens physiques électroniques facturés en Dinars Algériens (DZD), incluant les frais de livraison affichés avant validation.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">2. Conditions générales du paiement en ligne :</strong> Le règlement par carte CIB ou EDAHABIA s’effectue exclusivement sur la plateforme sécurisée interbancaire SATIM. Aucune donnée bancaire confidentielle n’est collectée ni stockée par le site marchand.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">3. Confirmation & assistance :</strong> La commande est confirmée après autorisation bancaire et génération du reçu SATIM. En cas de problème de paiement, veuillez contacter le numéro vert de la SATIM : 3020.
            </p>
          </>
        )}
      </div>

      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#1D1D1F]">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => onToggleAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#D2D2D7] accent-[#0071E3] shrink-0"
        />
        <span className="leading-snug">
          {isAr
            ? 'أقر بأنني قد قرأت وأوافق على الشروط العامة للبيع وشروط الدفع الإلكتروني عبر الإنترنت.'
            : 'Je reconnais avoir pris connaissance et j’accepte les Conditions Générales de Vente ainsi que les Conditions Générales du Paiement en Ligne.'}
        </span>
      </label>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
