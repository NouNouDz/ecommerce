'use client';

import {
  formatDzd,
  pickLocalized,
  type DeliveryWilayaDTO,
} from '@store/shared';
import React, { useEffect, useState } from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { useLanguage } from '@/context/LanguageContext';
import { apiClient } from '@/lib/api';

export default function DeliveryPolicyPage() {
  const { locale } = useLanguage();
  const [wilayas, setWilayas] = useState<DeliveryWilayaDTO[]>([]);

  useEffect(() => {
    apiClient.getDeliveryWilayas().then(setWilayas).catch(() => {});
  }, []);

  return (
    <LegalPageLayout
      titleFr="Politique et tarifs de livraison"
      titleAr="سياسة وأسعار التوصيل"
      subtitleFr="Tarifs configurés par Wilaya et délais indicatifs de livraison en Algérie."
      subtitleAr="رسوم التوصيل المحددة حسب الولاية والمدة التقديرية للتسليم في الجزائر."
      sections={[
        {
          headingFr: 'Modalités d’expédition',
          headingAr: 'إجراءات الشحن',
          bodyFr:
            'Les commandes confirmées sont préparées et confiées à notre réseau de livraison. Les délais affichés ci-dessous sont indicatifs et peuvent varier selon l’accessibilité de la commune et la confirmation téléphonique.',
          bodyAr:
            'يتم تجهيز الطلبات المؤكدة وتسليمها لشبكة التوصيل. المدد المعروضة أدناه تقديرية وقد تختلف حسب البلدية وتأكيد الموعد هاتفياً.',
        },
      ]}
    >
      <div className="overflow-hidden rounded-2xl border border-[#E5E5E7] bg-white">
        <div className="border-b border-[#E5E5E7] bg-[#FAFAFA] px-5 py-3.5 text-sm font-semibold text-[#1D1D1F]">
          {locale === 'ar' ? 'جدول رسوم التوصيل لـ 58 ولاية' : 'Grille tarifaire des 58 Wilayas'}
        </div>
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-start text-sm">
            <thead className="sticky top-0 bg-white border-b border-[#E5E5E7] text-xs uppercase text-[#6E6E73]">
              <tr>
                <th className="px-4 py-2.5 text-start">Wilaya</th>
                <th className="px-4 py-2.5 text-start">{locale === 'ar' ? 'التكلفة' : 'Tarif'}</th>
                <th className="px-4 py-2.5 text-start">{locale === 'ar' ? 'المدة التقديرية' : 'Délai indicatif'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E7]">
              {wilayas.map((w) => (
                <tr key={w.wilayaCode} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-2.5 font-medium text-[#1D1D1F]">
                    {w.wilayaCode} - {pickLocalized(w.wilayaNameFr, w.wilayaNameAr, locale)}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#1D1D1F]">
                    {formatDzd(w.feeDzd, locale)}
                  </td>
                  <td className="px-4 py-2.5 text-[#6E6E73]">
                    {w.estimatedDaysMin}–{w.estimatedDaysMax}{' '}
                    {locale === 'ar' ? 'أيام' : 'jours'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LegalPageLayout>
  );
}
