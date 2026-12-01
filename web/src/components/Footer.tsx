'use client';

import { pickLocalized } from '@store/shared';
import { Mail, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { CibEdahabiaLogos } from '@/components/CibEdahabiaLogos';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';

export function Footer() {
  const { locale, t } = useLanguage();
  const config = useStoreConfig();

  const storeName = pickLocalized(config.storeNameFr, config.storeNameAr, locale);
  const tagline = pickLocalized(config.taglineFr, config.taglineAr, locale);
  const address = pickLocalized(config.addressFr, config.addressAr, locale);

  return (
    <footer className="border-t border-[#E5E5E7] bg-[#F5F5F7] text-[#1D1D1F]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <h3 className="text-base font-semibold tracking-tight">{storeName}</h3>
            <p className="text-sm leading-relaxed text-[#6E6E73]">{tagline}</p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E7] bg-white px-3 py-1 text-xs font-medium text-[#1D1D1F]">
                <Truck className="h-3.5 w-3.5 text-[#0071E3]" />
                {locale === 'ar' ? 'توصيل 58 ولاية' : '58 Wilayas'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E7] bg-white px-3 py-1 text-xs font-medium text-[#1D1D1F]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0071E3]" />
                {locale === 'ar' ? 'الدفع عند الاستلام' : 'Paiement à la livraison'}
              </span>
              {config.paymentMethods.satim.enabled && <CibEdahabiaLogos compact />}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-3">
              {t.footer.shopTitle}
            </h4>
            <ul className="space-y-2 text-sm text-[#1D1D1F]">
              <li><Link href="/shop" className="hover:text-[#0071E3]">{t.nav.shop}</Link></li>
              <li><Link href="/shop?category=smartphones" className="hover:text-[#0071E3]">{t.nav.smartphones}</Link></li>
              <li><Link href="/shop?category=earphones" className="hover:text-[#0071E3]">{locale === 'ar' ? 'سماعات الأذن' : 'Écouteurs'}</Link></li>
              <li><Link href="/shop?category=chargers" className="hover:text-[#0071E3]">{locale === 'ar' ? 'الشواحن' : 'Chargeurs'}</Link></li>
              <li><Link href="/shop?onSale=true" className="hover:text-[#0071E3]">{t.nav.promotions}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-3">
              {t.footer.legalTitle}
            </h4>
            <ul className="space-y-2 text-sm text-[#1D1D1F]">
              <li><Link href="/about" className="hover:text-[#0071E3]">{t.footer.about}</Link></li>
              <li><Link href="/terms" className="hover:text-[#0071E3]">{t.footer.terms}</Link></li>
              <li><Link href="/privacy" className="hover:text-[#0071E3]">{t.footer.privacy}</Link></li>
              <li><Link href="/delivery-policy" className="hover:text-[#0071E3]">{t.footer.delivery}</Link></li>
              <li><Link href="/return-policy" className="hover:text-[#0071E3]">{t.footer.returns}</Link></li>
              <li><Link href="/faq" className="hover:text-[#0071E3]">{t.footer.faq}</Link></li>
              <li><Link href="/legal" className="hover:text-[#0071E3]">{t.footer.legal}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-3">
              {t.footer.contactTitle}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#6E6E73]">
              <li className="flex items-start gap-2">
                <Phone className="h-4 w-4 mt-0.5 shrink-0 text-[#1D1D1F]" />
                <span dir="ltr">{config.phone}</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="h-4 w-4 mt-0.5 shrink-0 text-[#1D1D1F]" />
                <span className="break-all">{config.email}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#1D1D1F]" />
                <span>{address}</span>
              </li>
              <li className="pt-1">
                <Link href="/contact" className="text-xs font-semibold text-[#0071E3] hover:underline">
                  {t.footer.contact} →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#E5E5E7] pt-6 text-xs text-[#6E6E73]">
          <p>© {new Date().getFullYear()} {storeName}. {t.footer.rights}</p>
          <div className="flex items-center gap-4">
            <span>DZD</span>
            <Link href="/admin" className="hover:text-[#1D1D1F]">{t.nav.admin}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
