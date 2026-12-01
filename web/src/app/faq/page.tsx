'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { FAQ_SECTIONS } from '@/lib/legalContent';

export default function FaqPage() {
  return (
    <LegalPageLayout
      titleFr="Questions fréquentes (FAQ)"
      titleAr="الأسئلة الشائعة"
      subtitleFr="Réponses aux questions courantes sur les commandes et la livraison."
      subtitleAr="إجابات عن أكثر الأسئلة شيوعاً حول الطلبات والتوصيل."
      sections={FAQ_SECTIONS}
    />
  );
}
