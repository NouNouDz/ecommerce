'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { TERMS_SECTIONS } from '@/lib/legalContent';

export default function TermsPage() {
  return (
    <LegalPageLayout
      titleFr="Conditions Générales d’Utilisation, de Vente et de Paiement en Ligne"
      titleAr="الشروط العامة للاستخدام والبيع والدفع الإلكتروني"
      subtitleFr="Conditions d’utilisation de la plateforme, vente de produits physiques et règlement en ligne (CGU / CGV)."
      subtitleAr="شروط استخدام المنصة وبيع المنتجات المادية والدفع الإلكتروني."
      sections={TERMS_SECTIONS}
    />
  );
}
