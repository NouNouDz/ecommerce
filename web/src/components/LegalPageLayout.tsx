'use client';

import { pickLocalized } from '@store/shared';
import Link from 'next/link';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';

export interface LegalSection {
  headingFr: string;
  headingAr: string;
  bodyFr: string;
  bodyAr: string;
}

export function LegalPageLayout({
  titleFr,
  titleAr,
  subtitleFr,
  subtitleAr,
  sections,
  children,
}: {
  titleFr: string;
  titleAr: string;
  subtitleFr: string;
  subtitleAr: string;
  sections: LegalSection[];
  children?: React.ReactNode;
}) {
  const { locale } = useLanguage();
  const config = useStoreConfig();
  const storeName = pickLocalized(config.storeNameFr, config.storeNameAr, locale);

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E7] bg-[#F5F5F7] py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
            {storeName}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
            {pickLocalized(titleFr, titleAr, locale)}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#6E6E73]">
            {pickLocalized(subtitleFr, subtitleAr, locale)}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {children}

        <div className="space-y-6">
          {sections.map((section, idx) => (
            <article
              key={idx}
              className="rounded-2xl border border-[#E5E5E7] bg-white p-6 space-y-2.5"
            >
              <h2 className="text-lg font-semibold text-[#1D1D1F]">
                {pickLocalized(section.headingFr, section.headingAr, locale)}
              </h2>
              <p className="text-sm leading-relaxed text-[#6E6E73] whitespace-pre-line">
                {pickLocalized(section.bodyFr, section.bodyAr, locale)}
              </p>
            </article>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[#E5E5E7] pt-6 text-xs text-[#6E6E73]">
          <Link href="/about" className="hover:text-[#1D1D1F] underline">À propos / من نحن</Link>
          <Link href="/contact" className="hover:text-[#1D1D1F] underline">Contact / اتصل بنا</Link>
          <Link href="/terms" className="hover:text-[#1D1D1F] underline">CGV / شروط البيع</Link>
          <Link href="/privacy" className="hover:text-[#1D1D1F] underline">Confidentialité / الخصوصية</Link>
          <Link href="/delivery-policy" className="hover:text-[#1D1D1F] underline">Livraison / التوصيل</Link>
          <Link href="/return-policy" className="hover:text-[#1D1D1F] underline">Retours / الاسترجاع</Link>
          <Link href="/faq" className="hover:text-[#1D1D1F] underline">FAQ / الأسئلة</Link>
          <Link href="/legal" className="hover:text-[#1D1D1F] underline">Mentions légales / البيانات القانونية</Link>
        </div>
      </div>
    </div>
  );
}
