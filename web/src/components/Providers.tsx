'use client';

import React from 'react';
import { CartProvider } from '@/context/CartContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { StoreConfigProvider } from '@/context/StoreConfigContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <StoreConfigProvider>
        <CartProvider>{children}</CartProvider>
      </StoreConfigProvider>
    </LanguageProvider>
  );
}
