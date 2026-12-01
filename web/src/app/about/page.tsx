'use client';

import React from 'react';
import { LegalPageLayout } from '@/components/LegalPageLayout';
import { ABOUT_SECTIONS } from '@/lib/legalContent';

export default function AboutPage() {
  return (
    <LegalPageLayout
      titleFr="À propos de notre boutique"
      titleAr="من نحن"
      subtitleFr="Boutique spécialisée en smartphones, accessoires et électronique physique en Algérie."
      subtitleAr="متجر متخصص في الهواتف الذكية والإكسسوارات والإلكترونيات المادية في الجزائر."
      sections={ABOUT_SECTIONS}
    />
  );
}
