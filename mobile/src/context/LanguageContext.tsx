import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Locale } from '@store/shared';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { I18nManager } from 'react-native';
import { getMobileStrings } from '../lib/i18n';

interface LanguageContextValue {
  locale: Locale;
  isRTL: boolean;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: ReturnType<typeof getMobileStrings>;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);
const STORAGE_KEY = 'atlas_mobile_locale';

export function MobileLanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fr');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'fr' || saved === 'ar') {
          setLocaleState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    const shouldRTL = next === 'ar';
    if (I18nManager.isRTL !== shouldRTL) {
      I18nManager.allowRTL(shouldRTL);
      I18nManager.forceRTL(shouldRTL);
    }
  };

  const toggleLocale = () => setLocale(locale === 'fr' ? 'ar' : 'fr');

  return (
    <LanguageContext.Provider
      value={{
        locale,
        isRTL: locale === 'ar',
        setLocale,
        toggleLocale,
        t: getMobileStrings(locale),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useMobileLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useMobileLanguage must be used within MobileLanguageProvider');
  return ctx;
}
