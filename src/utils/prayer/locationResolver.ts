import { getDefaultMethodForCountry } from './calculationMethods';
import { DEFAULT_CITY, findNearestCity, getCityById, inferCityFromTimezone } from './cities';
import { CalculationMethodId, CityLocation } from './types';

import type { CustomPrayerLocation, PrayerTimesState } from '@/redux/slices/prayerTimes';

export const NEAREST_CITY_SNAP_RADIUS_KM = 35;

export interface ResolvedPrayerLocation {
  resolvedCity: CityLocation | null;
  locationDisplayName: string;
  isAutoDetected: boolean;
  latitude: number;
  longitude: number;
  elevation: number;
  timeZone: string;
  defaultMethod: CalculationMethodId;
}

/**
 * Safely reads the browser's IANA timezone identifier.
 *
 * @returns {string | undefined} IANA timezone string or undefined if unavailable.
 */
export const getBrowserTimeZone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
};

/**
 * Returns the localized display name for a catalog city based on the active UI locale.
 *
 * @param {CityLocation} city - Catalog city entry.
 * @param {string} locale - Active UI locale code (e.g. 'fa', 'ar', 'en').
 * @returns {string} Localized city name.
 */
export const getLocalizedCityName = (city: CityLocation, locale: string): string => {
  const normalized = locale?.toLowerCase() ?? 'en';
  if (normalized.startsWith('fa')) {
    return city.nameFa || city.nameEn;
  }
  if (normalized.startsWith('ar')) {
    return city.nameAr || city.nameEn;
  }
  return city.nameEn;
};

/**
 * Formats GPS coordinates into a human-readable custom location payload.
 *
 * @param {number} latitude - GPS latitude in decimal degrees.
 * @param {number} longitude - GPS longitude in decimal degrees.
 * @param {string} locale - Active UI locale code.
 * @param {string} [browserTimeZone] - Browser IANA timezone identifier.
 * @returns {CustomPrayerLocation} Resolved custom location object for Redux persistence.
 */
export const buildGpsCustomLocation = (
  latitude: number,
  longitude: number,
  locale: string,
  browserTimeZone?: string,
): CustomPrayerLocation => {
  const { city, distanceKm } = findNearestCity(latitude, longitude);
  const latLabel = `${Math.abs(latitude).toFixed(2)}°${latitude >= 0 ? 'N' : 'S'}`;
  const lngLabel = `${Math.abs(longitude).toFixed(2)}°${longitude >= 0 ? 'E' : 'W'}`;
  const label =
    distanceKm <= NEAREST_CITY_SNAP_RADIUS_KM
      ? getLocalizedCityName(city, locale)
      : `${latLabel}, ${lngLabel}`;
  return {
    latitude,
    longitude,
    label,
    timeZone: browserTimeZone || city.timeZone || DEFAULT_CITY.timeZone,
    countryCode: distanceKm <= NEAREST_CITY_SNAP_RADIUS_KM ? city.countryCode : undefined,
  };
};

const cityToResolvedLocation = (
  city: CityLocation,
  locale: string,
  isAutoDetected: boolean,
): ResolvedPrayerLocation => ({
  resolvedCity: city,
  locationDisplayName: getLocalizedCityName(city, locale),
  isAutoDetected,
  latitude: city.latitude,
  longitude: city.longitude,
  elevation: city.elevation,
  timeZone: city.timeZone,
  defaultMethod: city.defaultMethod,
});

/**
 * Resolves coordinates, timezone, label, and default method from Redux prayer state.
 *
 * @param {PrayerTimesState} state - Persisted prayer preferences state.
 * @param {string | undefined} browserTimeZone - Browser IANA timezone if mounted.
 * @param {string} locale - Active UI locale code.
 * @returns {ResolvedPrayerLocation} Effective calculation location and display metadata.
 */
export const resolveEffectivePrayerLocation = (
  state: PrayerTimesState,
  browserTimeZone: string | undefined,
  locale: string,
): ResolvedPrayerLocation => {
  if (state.locationMode === 'gps' && state.customLocation) {
    const { latitude, longitude, label, timeZone, countryCode } = state.customLocation;
    return {
      resolvedCity: null,
      locationDisplayName: label,
      isAutoDetected: false,
      latitude,
      longitude,
      elevation: 0,
      timeZone: timeZone || browserTimeZone || DEFAULT_CITY.timeZone,
      defaultMethod: getDefaultMethodForCountry(countryCode),
    };
  }
  if (state.locationMode === 'city' && state.selectedCityId) {
    const city = getCityById(state.selectedCityId);
    if (city) {
      return cityToResolvedLocation(city, locale, false);
    }
  }
  return cityToResolvedLocation(inferCityFromTimezone(browserTimeZone), locale, true);
};
