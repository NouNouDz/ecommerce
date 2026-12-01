import { getWilayaByCode, isValidWilayaCommune } from '../data/algeria';

/**
 * Validates and normalizes Algerian phone numbers to canonical +213 format.
 * Supports mobile (+213 5/6/7XXXXXXXX, 05/06/07XXXXXXXX, 00213...) and
 * fixed landlines (+213 2/3/4XXXXXXXX, 02/03/04XXXXXXX).
 */
export function normalizeAlgerianPhone(raw: string): string | null {
  if (!raw || typeof raw !== 'string') return null;

  const compact = raw.replace(/[\s\-().]/g, '');

  let national = '';
  if (compact.startsWith('+213')) {
    national = compact.slice(4);
  } else if (compact.startsWith('00213')) {
    national = compact.slice(5);
  } else if (compact.startsWith('213') && compact.length >= 11) {
    national = compact.slice(3);
  } else if (compact.startsWith('0')) {
    national = compact.slice(1);
  } else {
    return null;
  }

  // Strip accidental leading zero after +213 (e.g. +2130550...)
  if (national.startsWith('0')) {
    national = national.slice(1);
  }

  // Mobile: 5, 6, 7 followed by 8 digits (total 9 digits national)
  if (/^[567]\d{8}$/.test(national)) {
    return `+213${national}`;
  }

  // Landline: 2x, 3x, 4x followed by 6 digits (total 8 digits national)
  if (/^[234]\d{7}$/.test(national)) {
    return `+213${national}`;
  }

  return null;
}

export function isValidAlgerianPhone(raw: string): boolean {
  return normalizeAlgerianPhone(raw) !== null;
}

export function formatAlgerianPhoneDisplay(raw: string): string {
  const normalized = normalizeAlgerianPhone(raw);
  if (!normalized) return raw;
  const national = normalized.slice(4);
  if (national.length === 9) {
    return `+213 ${national[0]} ${national.slice(1, 3)} ${national.slice(3, 5)} ${national.slice(5, 7)} ${national.slice(7, 9)}`;
  }
  return `+213 ${national.slice(0, 2)} ${national.slice(2, 4)} ${national.slice(4, 6)} ${national.slice(6, 8)}`;
}

export interface OrderValidationError {
  field:
    | 'customerName'
    | 'phone'
    | 'wilayaCode'
    | 'commune'
    | 'address'
    | 'paymentMethod'
    | 'items';
  code: string;
}

export function validateCheckoutFields(input: {
  customerName: string;
  phone: string;
  wilayaCode: string;
  commune: string;
  address: string;
  paymentMethod: string;
  itemsCount: number;
}): OrderValidationError[] {
  const errors: OrderValidationError[] = [];

  if (!input.customerName || input.customerName.trim().length < 3) {
    errors.push({ field: 'customerName', code: 'invalid_name' });
  }
  if (!isValidAlgerianPhone(input.phone)) {
    errors.push({ field: 'phone', code: 'invalid_phone' });
  }
  const wilaya = getWilayaByCode(input.wilayaCode);
  if (!wilaya) {
    errors.push({ field: 'wilayaCode', code: 'invalid_wilaya' });
  } else if (!input.commune || !isValidWilayaCommune(wilaya.code, input.commune)) {
    errors.push({ field: 'commune', code: 'invalid_commune' });
  }
  if (!input.address || input.address.trim().length < 6) {
    errors.push({ field: 'address', code: 'invalid_address' });
  }
  if (input.paymentMethod !== 'cod' && input.paymentMethod !== 'satim') {
    errors.push({ field: 'paymentMethod', code: 'invalid_payment_method' });
  }
  if (input.itemsCount < 1) {
    errors.push({ field: 'items', code: 'empty_cart' });
  }

  return errors;
}
