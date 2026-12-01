import rawLocations from './algeria-locations.json';
import type { CommuneData, WilayaData } from '../types';

export const WILAYAS: WilayaData[] = rawLocations as WilayaData[];

const wilayaMap = new Map<string, WilayaData>(
  WILAYAS.map((w) => [w.code.padStart(2, '0'), w]),
);

export function getWilayaByCode(code: string): WilayaData | undefined {
  return wilayaMap.get(String(code).trim().padStart(2, '0'));
}

export function getCommunesByWilaya(code: string): CommuneData[] {
  return getWilayaByCode(code)?.communes ?? [];
}

export function isValidWilayaCommune(wilayaCode: string, communeName: string): boolean {
  const wilaya = getWilayaByCode(wilayaCode);
  if (!wilaya) return false;
  const target = communeName.trim().toLowerCase();
  return wilaya.communes.some(
    (c) => c.nameFr.toLowerCase() === target || c.nameAr.toLowerCase() === target,
  );
}
