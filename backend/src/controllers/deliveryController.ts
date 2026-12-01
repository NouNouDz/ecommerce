import { getCommunesByWilaya } from '@store/shared';
import type { Request, Response } from 'express';
import { DEFAULT_WILAYA_DELIVERY_FEES } from '../config/deliveryFees';
import { DeliveryConfig } from '../models';

export async function ensureDeliveryConfigsSeeded(): Promise<void> {
  const count = await DeliveryConfig.countDocuments();
  if (count === 0) {
    await DeliveryConfig.insertMany(DEFAULT_WILAYA_DELIVERY_FEES);
  }
}

export async function listDeliveryWilayas(_req: Request, res: Response): Promise<void> {
  await ensureDeliveryConfigsSeeded();

  const configs = await DeliveryConfig.find({ isActive: true })
    .sort({ wilayaCode: 1 })
    .lean();

  const result = configs.map((cfg) => ({
    wilayaCode: cfg.wilayaCode,
    wilayaNameFr: cfg.wilayaNameFr,
    wilayaNameAr: cfg.wilayaNameAr,
    feeDzd: cfg.feeDzd,
    estimatedDaysMin: cfg.estimatedDaysMin,
    estimatedDaysMax: cfg.estimatedDaysMax,
    isActive: cfg.isActive,
    communes: getCommunesByWilaya(cfg.wilayaCode),
  }));

  res.json(result);
}
