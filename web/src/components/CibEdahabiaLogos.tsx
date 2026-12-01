'use client';

import React from 'react';

export function CibEdahabiaLogos({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white px-1.5 py-0.5 border border-[#E5E5E7] shadow-2xs shrink-0 ${
        compact ? 'h-8' : 'h-10'
      }`}
    >
      <img
        src="/images/satim/logo-interoperabilite-final.png"
        alt="CIB / EDAHABIA"
        className={`${compact ? 'h-6' : 'h-8'} w-auto object-contain`}
      />
    </span>
  );
}

export function Satim3020Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center justify-center rounded-lg bg-white px-1.5 py-0.5 border border-[#E5E5E7] shrink-0">
      <img
        src="/images/satim/3020.png"
        alt="SATIM 3020 Appel Gratuit"
        className={`${compact ? 'h-7' : 'h-9'} w-auto object-contain`}
      />
    </span>
  );
}
