import type { Locale } from '../types';

/**
 * Formats integer/decimal amounts in Algerian Dinar (DZD) using standard
 * Western numerals familiar across both French and Arabic storefronts in Algeria.
 */
export function formatDzd(amount: number, locale: Locale = 'fr'): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formattedNumber = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return locale === 'ar' ? `${formattedNumber} د.ج (DZD)` : `${formattedNumber} DZD`;
}

export function calculateDiscountPercent(
  priceDzd: number,
  compareAtPriceDzd?: number | null,
): number | null {
  if (!compareAtPriceDzd || compareAtPriceDzd <= priceDzd || compareAtPriceDzd <= 0) {
    return null;
  }
  return Math.round(((compareAtPriceDzd - priceDzd) / compareAtPriceDzd) * 100);
}

export function pickLocalized(fr: string, ar: string, locale: Locale): string {
  if (locale === 'ar') {
    return ar && ar.trim().length > 0 ? ar : fr;
  }
  return fr && fr.trim().length > 0 ? fr : ar;
}
