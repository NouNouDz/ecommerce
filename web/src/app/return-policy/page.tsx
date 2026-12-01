'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { RETURN_SECTIONS } from '@/lib/legalContent';

export default function ReturnPolicyPage() {
  return (
    <LegalPageLayout
      titleFr="Politique de retour et remboursement"
      titleAr="سياسة الاسترجاع والاسترداد"
      subtitleFr="Procédure applicable aux produits physiques retournés ou échangés."
      subtitleAr="الإجراءات المطبقة على المنتجات المادية المرتجعة أو المستبدلة."
      sections={RETURN_SECTIONS}
    />
  );
}
