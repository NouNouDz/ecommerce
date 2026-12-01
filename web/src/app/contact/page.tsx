'use client';

import { pickLocalized } from '@store/shared';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';

export default function ContactPage() {
  const { locale } = useLanguage();
  const config = useStoreConfig();

  return (
    <LegalPageLayout
      titleFr="Contactez-nous"
      titleAr="اتصل بنا"
      subtitleFr="Coordonnées directes de notre service client et point de contact en Algérie."
      subtitleAr="بيانات التواصل المباشر مع خدمة الزبائن ومقر المتجر في الجزائر."
      sections={[
        {
          headingFr: 'Service après-vente et commandes',
          headingAr: 'خدمة الزبائن ومتابعة الطلبات',
          bodyFr:
            'Pour toute question concernant un smartphone, un accessoire ou le suivi de votre commande, contactez-nous par téléphone, WhatsApp ou e-mail aux horaires indiqués ci-dessus.',
          bodyAr:
            'لأي استفسار حول هاتف أو ملحق أو لمتابعة طلبك، تواصل معنا عبر الهاتف أو واتساب أو البريد الإلكتروني خلال أوقات العمل الموضحة أعلاه.',
        },
      ]}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
            <Phone className="h-4 w-4 text-[#0071E3]" />
            <span>{locale === 'ar' ? 'الهاتف' : 'Téléphone'}</span>
          </div>
          <p className="text-sm text-[#6E6E73]" dir="ltr">{config.phone}</p>
        </div>

        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
            <MessageCircle className="h-4 w-4 text-[#0071E3]" />
            <span>WhatsApp</span>
          </div>
          <p className="text-sm text-[#6E6E73]" dir="ltr">{config.whatsapp}</p>
        </div>

        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
            <Mail className="h-4 w-4 text-[#0071E3]" />
            <span>{locale === 'ar' ? 'البريد الإلكتروني' : 'E-mail'}</span>
          </div>
          <p className="text-sm text-[#6E6E73] break-all">{config.email}</p>
        </div>

        <div className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
            <Clock className="h-4 w-4 text-[#0071E3]" />
            <span>{locale === 'ar' ? 'أوقات العمل' : 'Horaires'}</span>
          </div>
          <p className="text-sm text-[#6E6E73]">
            {pickLocalized(config.hoursFr, config.hoursAr, locale)}
          </p>
        </div>

        <div className="sm:col-span-2 rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
            <MapPin className="h-4 w-4 text-[#0071E3]" />
            <span>{locale === 'ar' ? 'العنوان' : 'Adresse'}</span>
          </div>
          <p className="text-sm text-[#6E6E73]">
            {pickLocalized(config.addressFr, config.addressAr, locale)}
          </p>
        </div>
      </div>
    </LegalPageLayout>
  );
}
