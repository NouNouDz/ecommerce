'use client';

import type { StoreSettingsDTO } from '@store/shared';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

const FALLBACK_CONFIG: StoreSettingsDTO = {
  storeNameFr: 'GSF Simou',
  storeNameAr: 'جي اس اف سيمو',
  taglineFr: 'Smartphones, accessoires et électronique authentiques en Algérie',
  taglineAr: 'هواتف ذكية، إكسسوارات وإلكترونيات أصلية في الجزائر',
  phone: '+213 542 14 75 70',
  whatsapp: '+213 542 14 75 70',
  email: 'contact@xflexy.com',
  addressFr: 'Oudjlida Tlemcen, Tlemcen, Algérie',
  addressAr: 'اوجليدة تلمسان، تلمسان، الجزائر',
  hoursFr: 'Samedi – Jeudi, 09h00 – 18h00',
  hoursAr: 'السبت – الخميس، 09:00 – 18:00',
  legalEntityPlaceholderFr: 'GSF Simou',
  legalEntityPlaceholderAr: 'GSF Simou',
  rcPlaceholder: '',
  nifPlaceholder: '',
  nisPlaceholder: '',
  artPlaceholder: '',
  paymentMethods: {
    cod: { enabled: true },
    satim: {
      enabled: false,
      statusNoteFr: 'Bientôt disponible — en attente d’activation officielle auprès de SATIM.',
      statusNoteAr: 'قريباً — في انتظار التفعيل الرسمي عبر SATIM.',
    },
  },
};

const StoreConfigContext = createContext<StoreSettingsDTO>(FALLBACK_CONFIG);

export function StoreConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<StoreSettingsDTO>(FALLBACK_CONFIG);

  useEffect(() => {
    apiClient
      .getStoreConfig()
      .then((res) => setConfig(res))
      .catch(() => {
        // Keep fallback if API temporarily unreachable
      });
  }, []);

  return (
    <StoreConfigContext.Provider value={config}>
      {children}
    </StoreConfigContext.Provider>
  );
}

export function useStoreConfig() {
  return useContext(StoreConfigContext);
}
