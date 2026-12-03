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
            ? 'الشروط العامة للاستخدام والبيع والدفع الإلكتروني'
            : 'Conditions générales d’utilisation, de vente et de paiement en ligne'}
        </h3>
        <Link
          href="/terms"
          target="_blank"
          className="text-[11px] font-semibold text-[#0071E3] hover:underline shrink-0"
        >
          {isAr ? 'قراءة الشروط كاملة' : 'Lire les CGU / CGV'}
        </Link>
      </div>

      <div className="max-h-44 overflow-y-auto rounded-xl border border-[#E5E5E7] bg-[#FAFAFA] p-3 text-xs leading-relaxed text-[#6E6E73] space-y-2">
        {isAr ? (
          <>
            <p>
              <strong className="text-[#1D1D1F]">1. شروط استخدام المنصة (CGU) :</strong> يلتزم المستخدم بتقديم معلومات صحيحة وكاملة عند الطلب (الاسم، رقم الهاتف الجزائري، العنوان) وعدم استخدام أي وسائل آلية أو روبوتات أثناء التصفح أو الدفع.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">2. شروط بيع المنتجات (CGV) :</strong> جميع المنتجات المعروضة هي سلع إلكترونية مادية أصلية مسعرة بالدينار الجزائري (DZD) مع عرض رسوم التوصيل حسب الولاية قبل تأكيد الطلب.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">3. شروط الدفع الإلكتروني (CIB / الذهبية) :</strong> تتم معالجة الدفع بالبطاقة البنكية CIB أو البطاقة الذهبية حصرياً عبر منصة الدفع البيبنكية المؤمّنة. لا يقوم المتجر بجمع أو حفظ أرقام بطاقتك أو رمزك السري، ولا يُؤكد الطلب إلا بعد المصادقة المصرفية وإصدار وصل الدفع.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong className="text-[#1D1D1F]">1. Conditions générales d’utilisation (CGU) :</strong> L’utilisateur s’engage à fournir des coordonnées exactes (nom, téléphone algérien, adresse) et à ne recourir à aucun dispositif automatisé lors de la commande. L’accès au service est réservé aux personnes majeures ou autorisées.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">2. Conditions générales de vente (CGV) :</strong> Tous les articles vendus sont des biens physiques électroniques facturés en Dinars Algériens (DZD), incluant les frais de livraison affichés avant validation.
            </p>
            <p>
              <strong className="text-[#1D1D1F]">3. Conditions générales du paiement en ligne (CIB / EDAHABIA) :</strong> Le règlement par carte CIB ou EDAHABIA s’effectue exclusivement sur la plateforme de paiement interbancaire sécurisée dédiée. Aucune donnée bancaire confidentielle n’est collectée ni stockée par le site marchand, et la commande est confirmée après autorisation bancaire.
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
            ? 'أقر بأنني قد قرأت وأوافق على الشروط العامة للاستخدام (CGU)، الشروط العامة للبيع (CGV) وشروط الدفع الإلكتروني.'
            : 'Je reconnais avoir pris connaissance et j’accepte les Conditions Générales d’Utilisation (CGU), les Conditions Générales de Vente et les Conditions du Paiement en Ligne.'}
        </span>
      </label>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
