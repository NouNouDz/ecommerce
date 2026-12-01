'use client';

import { pickLocalized } from '@store/shared';
import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';

export default function LegalNoticePage() {
  const { locale } = useLanguage();
  const config = useStoreConfig();

  const emptyFallback = locale === 'ar' ? '[غير محدد]' : '[Non renseigné]';

  const rows = [
    {
      labelFr: 'Raison sociale / Éditeur',
      labelAr: 'الاسم التجاري / الجهة المالكة',
      value: pickLocalized(config.legalEntityPlaceholderFr, config.legalEntityPlaceholderAr, locale) || emptyFallback,
    },
    {
      labelFr: 'Nom commercial',
      labelAr: 'الاسم التجاري للمتجر',
      value: pickLocalized(config.storeNameFr, config.storeNameAr, locale) || emptyFallback,
    },
    {
      labelFr: 'Registre de Commerce (RC)',
      labelAr: 'رقم السجل التجاري (RC)',
      value: config.rcPlaceholder || emptyFallback,
    },
    {
      labelFr: 'Numéro d’Identification Fiscale (NIF)',
      labelAr: 'رقم التعريف الجبائي (NIF)',
      value: config.nifPlaceholder || emptyFallback,
    },
    {
      labelFr: 'Numéro d’Identification Statistique (NIS)',
      labelAr: 'رقم التعريف الإحصائي (NIS)',
      value: config.nisPlaceholder || emptyFallback,
    },
    {
      labelFr: 'Article d’Imposition (ART)',
      labelAr: 'رقم المادة الجبائية (ART)',
      value: config.artPlaceholder || emptyFallback,
    },
    {
      labelFr: 'Adresse du siège',
      labelAr: 'عنوان المقر',
      value: pickLocalized(config.addressFr, config.addressAr, locale),
    },
    {
      labelFr: 'Contact',
      labelAr: 'التواصل',
      value: `${config.phone} — ${config.email}`,
    },
  ];

  return (
    <LegalPageLayout
      titleFr="Mentions légales du commerçant"
      titleAr="البيانات القانونية للتاجر"
      subtitleFr="Champs configurables à compléter avec vos justificatifs commerciaux officiels."
      subtitleAr="حقول قابلة للتعديل تُستكمل ببيانات السجل التجاري والوثائق الرسمية الخاصة بنشاطك."
      sections={[
        {
          headingFr: 'Note de personnalisation',
          headingAr: 'ملاحظة التخصيص',
          bodyFr:
            'Aucune information légale n’a été inventée. Avant la mise en production ou la soumission à SATIM, complétez ces champs depuis l’interface d’administration ou le fichier de configuration du backend.',
          bodyAr:
            'لم يتم اختلاق أي أرقام أو بيانات قانونية. قبل الإطلاق الفعلي أو التقديم لخدمة SATIM، يرجى تعبئة هذه الحقول من لوحة الإدارة أو ملف الإعدادات في الخادم.',
        },
      ]}
    >
      <div className="overflow-hidden rounded-2xl border border-[#E5E5E7] bg-white">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid gap-2 border-b border-[#E5E5E7] px-5 py-3.5 text-sm sm:grid-cols-3 last:border-b-0 odd:bg-[#FAFAFA]"
          >
            <span className="font-semibold text-[#1D1D1F]">
              {pickLocalized(row.labelFr, row.labelAr, locale)}
            </span>
            <span className="sm:col-span-2 text-[#6E6E73]">{row.value}</span>
          </div>
        ))}
      </div>
    </LegalPageLayout>
  );
}
