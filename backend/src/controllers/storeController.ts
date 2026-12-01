import type { Request, Response } from 'express';
import { DEFAULT_MERCHANT_SETTINGS } from '../config/merchantDefaults';
import { StoreSettings } from '../models';
import { getPublicPaymentMethodsStatus } from '../services/payment/PaymentProvider';

export async function getOrInitStoreSettings() {
  const existing = await StoreSettings.findOne({ singletonKey: 'default' }).lean();
  if (existing) {
    return existing;
  }
  const created = await StoreSettings.create(DEFAULT_MERCHANT_SETTINGS);
  return created.toObject();
}

export async function getStoreConfig(_req: Request, res: Response): Promise<void> {
  const settings = await getOrInitStoreSettings();
  res.json({
    storeNameFr: settings.storeNameFr,
    storeNameAr: settings.storeNameAr,
    taglineFr: settings.taglineFr,
    taglineAr: settings.taglineAr,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    email: settings.email,
    addressFr: settings.addressFr,
    addressAr: settings.addressAr,
    hoursFr: settings.hoursFr,
    hoursAr: settings.hoursAr,
    legalEntityPlaceholderFr: settings.legalEntityPlaceholderFr,
    legalEntityPlaceholderAr: settings.legalEntityPlaceholderAr,
    rcPlaceholder: settings.rcPlaceholder,
    nifPlaceholder: settings.nifPlaceholder,
    nisPlaceholder: settings.nisPlaceholder,
    artPlaceholder: settings.artPlaceholder,
    paymentMethods: getPublicPaymentMethodsStatus(),
  });
}
