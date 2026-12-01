'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { PRIVACY_SECTIONS } from '@/lib/legalContent';

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      titleFr="Politique de confidentialité"
      titleAr="سياسة الخصوصية"
      subtitleFr="Protection et traitement de vos données personnelles de commande."
      subtitleAr="حماية ومعالجة بياناتك الشخصية المتعلقة بالطلبات."
      sections={PRIVACY_SECTIONS}
    />
  );
}
