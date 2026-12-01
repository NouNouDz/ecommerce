'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { TERMS_SECTIONS } from '@/lib/legalContent';

export default function TermsPage() {
  return (
    <LegalPageLayout
      titleFr="Conditions Générales de Vente"
      titleAr="شروط البيع العامة"
      subtitleFr="Conditions applicables aux achats de biens physiques sur la boutique."
      subtitleAr="الشروط المطبقة على شراء المنتجات المادية عبر المتجر."
      sections={TERMS_SECTIONS}
    />
  );
}
