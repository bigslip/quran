/**
 * Provincial capitals of Iran with geographical coordinates and elevations.
 * Re-exported from the unified global city catalog for backwards compatibility.
 * Default city is Tehran (35.70° N, 51.42° E).
 */

import { IRANIAN_CITIES } from './cities.ts';
import type { CityLocation } from './types.ts';

export type IranianCity = CityLocation;

export const IRANIAN_PROVINCIAL_CAPITALS: IranianCity[] = IRANIAN_CITIES;

export const DEFAULT_CITY: IranianCity = IRANIAN_PROVINCIAL_CAPITALS[0];

export function getCityById(id: string): IranianCity | undefined {
  return IRANIAN_PROVINCIAL_CAPITALS.find((city) => city.id === id);
}
