import GLOBAL_CITIES from './globalCitiesData';
import IRANIAN_CITIES from './iranianCitiesData';
import { degToRad } from './solarPosition';
import { CityLocation } from './types';

export { GLOBAL_CITIES, IRANIAN_CITIES };

export const ALL_CITIES: CityLocation[] = [...IRANIAN_CITIES, ...GLOBAL_CITIES];

export const DEFAULT_CITY: CityLocation = IRANIAN_CITIES[0];

const EARTH_RADIUS_KM = 6371;

const TIMEZONE_CITY_MAP = new Map<string, string>([
  ['Asia/Tehran', 'tehran'],
  ['Iran', 'tehran'],
  ['Asia/Riyadh', 'riyadh'],
  ['Asia/Dubai', 'dubai'],
  ['Asia/Baghdad', 'baghdad'],
  ['Africa/Cairo', 'cairo'],
  ['Europe/Istanbul', 'istanbul'],
  ['Asia/Istanbul', 'istanbul'],
  ['Europe/London', 'london'],
  ['Europe/Berlin', 'berlin'],
  ['America/New_York', 'new-york'],
  ['US/Eastern', 'new-york'],
  ['America/Chicago', 'chicago'],
  ['US/Central', 'chicago'],
  ['America/Los_Angeles', 'los-angeles'],
  ['US/Pacific', 'los-angeles'],
  ['America/Toronto', 'toronto'],
  ['America/Montreal', 'montreal'],
  ['Canada/Eastern', 'toronto'],
  ['Canada/Pacific', 'vancouver'],
  ['Asia/Kolkata', 'delhi'],
  ['Asia/Calcutta', 'delhi'],
  ['Asia/Karachi', 'karachi'],
  ['Australia/Sydney', 'sydney'],
  ['Australia/Melbourne', 'melbourne'],
]);

const CITY_BY_ID = new Map<string, CityLocation>(ALL_CITIES.map((city) => [city.id, city]));

/**
 * Looks up a city by its canonical identifier.
 *
 * @param {string} id - City identifier (e.g. 'tehran', 'london').
 * @returns {CityLocation | undefined} Matching city location or undefined.
 */
export const getCityById = (id: string): CityLocation | undefined => CITY_BY_ID.get(id);

/**
 * Infers a best-fit city from an IANA timezone string, falling back to Tehran.
 *
 * @param {string} [timeZone] - IANA timezone identifier (e.g. 'Europe/Berlin').
 * @returns {CityLocation} Best matching city or DEFAULT_CITY.
 */
export const inferCityFromTimezone = (timeZone?: string): CityLocation => {
  if (!timeZone) {
    return DEFAULT_CITY;
  }
  const trimmed = timeZone.trim();
  const mappedId = TIMEZONE_CITY_MAP.get(trimmed);
  if (mappedId) {
    const mappedCity = CITY_BY_ID.get(mappedId);
    if (mappedCity) {
      return mappedCity;
    }
  }
  const exactMatch = ALL_CITIES.find((city) => city.timeZone === trimmed);
  if (exactMatch) {
    return exactMatch;
  }
  const lower = trimmed.toLowerCase();
  return ALL_CITIES.find((city) => city.timeZone.toLowerCase() === lower) ?? DEFAULT_CITY;
};

const haversineDistanceKm = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const dLat = degToRad(lat2 - lat1);
  const dLng = degToRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(degToRad(lat1)) * Math.cos(degToRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Finds the geographically nearest catalog city using the Haversine formula.
 *
 * @param {number} latitude - Latitude in decimal degrees.
 * @param {number} longitude - Longitude in decimal degrees.
 * @returns {{ city: CityLocation; distanceKm: number }} Nearest city and great-circle distance in km.
 */
export const findNearestCity = (
  latitude: number,
  longitude: number,
): { city: CityLocation; distanceKm: number } => {
  let nearestCity = DEFAULT_CITY;
  let minDistance = Number.POSITIVE_INFINITY;
  ALL_CITIES.forEach((city) => {
    const distance = haversineDistanceKm(latitude, longitude, city.latitude, city.longitude);
    if (distance < minDistance) {
      minDistance = distance;
      nearestCity = city;
    }
  });
  return { city: nearestCity, distanceKm: minDistance };
};

const normalizeSearchText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[\u064A\u0649\u0626]/g, '\u06CC')
    .replace(/\u0643/g, '\u06A9')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[\u200C-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const scoreCityMatch = (city: CityLocation, normalizedQuery: string): number => {
  const fields = [
    city.nameEn,
    city.countryNameEn,
    city.id,
    city.nameFa,
    city.nameAr,
    city.nameNative,
  ]
    .filter((value): value is string => Boolean(value))
    .map(normalizeSearchText);
  let bestScore = 0;
  fields.forEach((field) => {
    if (field === normalizedQuery) {
      bestScore = Math.max(bestScore, 3);
    } else if (field.startsWith(normalizedQuery)) {
      bestScore = Math.max(bestScore, 2);
    } else if (field.includes(normalizedQuery)) {
      bestScore = Math.max(bestScore, 1);
    }
  });
  return bestScore;
};

/**
 * Searches cities across English, Persian, Arabic, and native names with script normalization.
 *
 * @param {string} query - Free-text search query.
 * @param {string} [preferredLocale] - Optional locale ('fa' prioritizes Iranian cities).
 * @returns {CityLocation[]} Matching cities ordered by relevance.
 */
export const searchCities = (query: string, preferredLocale?: string): CityLocation[] => {
  const prioritizeIran = Boolean(preferredLocale && preferredLocale.toLowerCase().startsWith('fa'));
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return prioritizeIran ? [...IRANIAN_CITIES, ...GLOBAL_CITIES] : [...ALL_CITIES];
  }
  const scored: { city: CityLocation; score: number }[] = [];
  ALL_CITIES.forEach((city) => {
    const score = scoreCityMatch(city, normalizedQuery);
    if (score > 0) {
      scored.push({ city, score });
    }
  });
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    if (prioritizeIran) {
      return (b.city.isIranianCapital ? 1 : 0) - (a.city.isIranianCapital ? 1 : 0);
    }
    return 0;
  });
  return scored.map((entry) => entry.city);
};
