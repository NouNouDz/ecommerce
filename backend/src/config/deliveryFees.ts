import { WILAYAS } from '@store/shared';

export interface WilayaDeliverySeed {
  wilayaCode: string;
  wilayaNameFr: string;
  wilayaNameAr: string;
  feeDzd: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  isActive: boolean;
}

const ALGIERS_CODES = new Set(['16']);
const SURROUNDING_CENTER_CODES = new Set(['09', '35', '42']);
const MAJOR_NORTH_CODES = new Set([
  '06', '15', '19', '21', '23', '25', '31', '13', '27', '10', '26', '02', '18',
]);
const HIGHLANDS_CODES = new Set([
  '04', '05', '07', '12', '14', '17', '20', '22', '24', '28', '29', '34', '36', '38', '40', '41', '43', '44', '46', '48',
]);
const DEEP_SOUTH_CODES = new Set(['01', '11', '33', '37', '50', '52', '53', '54', '56']);

/**
 * Default Algerian Wilaya delivery configuration (all values editable in DB).
 * Keeps delivery pricing transparent without hardcoding or fabricating guarantees.
 */
export const DEFAULT_WILAYA_DELIVERY_FEES: WilayaDeliverySeed[] = WILAYAS.map((w) => {
  const code = w.code;
  let feeDzd = 800;
  let estimatedDaysMin = 2;
  let estimatedDaysMax = 4;

  if (ALGIERS_CODES.has(code)) {
    feeDzd = 400;
    estimatedDaysMin = 1;
    estimatedDaysMax = 2;
  } else if (SURROUNDING_CENTER_CODES.has(code)) {
    feeDzd = 500;
    estimatedDaysMin = 1;
    estimatedDaysMax = 2;
  } else if (MAJOR_NORTH_CODES.has(code)) {
    feeDzd = 650;
    estimatedDaysMin = 2;
    estimatedDaysMax = 3;
  } else if (HIGHLANDS_CODES.has(code)) {
    feeDzd = 750;
    estimatedDaysMin = 2;
    estimatedDaysMax = 4;
  } else if (DEEP_SOUTH_CODES.has(code)) {
    feeDzd = 1200;
    estimatedDaysMin = 4;
    estimatedDaysMax = 7;
  } else {
    // Intermediate Sahara wilayas (03, 08, 30, 32, 39, 45, 47, 49, 51, 55, 57, 58)
    feeDzd = 950;
    estimatedDaysMin = 3;
    estimatedDaysMax = 5;
  }

  return {
    wilayaCode: code,
    wilayaNameFr: w.nameFr,
    wilayaNameAr: w.nameAr,
    feeDzd,
    estimatedDaysMin,
    estimatedDaysMax,
    isActive: true,
  };
});
