import { expect, it } from 'vitest';

import { getDefaultMethodForCountry } from './calculationMethods';
import {
  ALL_CITIES,
  DEFAULT_CITY,
  findNearestCity,
  getCityById,
  GLOBAL_CITIES,
  inferCityFromTimezone,
  IRANIAN_CITIES,
  searchCities,
} from './cities';
import { CalculationMethodId } from './types';

it('contains all 31 Iranian provincial capitals with Tehran default and valid coordinates', () => {
  expect(IRANIAN_CITIES).toHaveLength(31);
  expect(DEFAULT_CITY.id).toBe('tehran');
  expect(DEFAULT_CITY.nameFa).toBe('تهران');
  expect(DEFAULT_CITY.latitude).toBe(35.7);
  expect(DEFAULT_CITY.longitude).toBe(51.42);
  expect(getCityById('shahr-e-kord')?.nameFa).toBe('شهرکرد');
  IRANIAN_CITIES.forEach((city) => {
    expect(city.countryCode).toBe('IR');
    expect(city.timeZone).toBe('Asia/Tehran');
    expect(city.defaultMethod).toBe(CalculationMethodId.TEHRAN);
    expect(city.isIranianCapital).toBe(true);
    expect(city.latitude).toBeGreaterThanOrEqual(25);
    expect(city.latitude).toBeLessThanOrEqual(40);
    expect(city.longitude).toBeGreaterThanOrEqual(44);
    expect(city.longitude).toBeLessThanOrEqual(64);
  });
});

it('contains curated global cities with unique IDs and valid country default methods', () => {
  expect(GLOBAL_CITIES.length).toBeGreaterThanOrEqual(60);
  expect(ALL_CITIES.length).toBe(IRANIAN_CITIES.length + GLOBAL_CITIES.length);
  const ids = new Set(ALL_CITIES.map((c) => c.id));
  expect(ids.size).toBe(ALL_CITIES.length);
  expect(getCityById('makkah')?.defaultMethod).toBe(CalculationMethodId.UMM_AL_QURA);
  expect(getCityById('new-york')?.defaultMethod).toBe(CalculationMethodId.ISNA);
  expect(getCityById('istanbul')?.defaultMethod).toBe(CalculationMethodId.TURKEY);
  expect(getCityById('najaf')?.defaultMethod).toBe(CalculationMethodId.JAFARI);
  expect(getCityById('non-existent')).toBeUndefined();
  expect(getDefaultMethodForCountry('EG')).toBe(CalculationMethodId.EGYPT);
  expect(getDefaultMethodForCountry('PK')).toBe(CalculationMethodId.KARACHI);
  expect(getDefaultMethodForCountry(undefined)).toBe(CalculationMethodId.MWL);
});

it('infers canonical cities from IANA timezones and falls back to Tehran', () => {
  expect(inferCityFromTimezone('Asia/Tehran').id).toBe('tehran');
  expect(inferCityFromTimezone('Europe/Berlin').id).toBe('berlin');
  expect(inferCityFromTimezone('America/New_York').id).toBe('new-york');
  expect(inferCityFromTimezone('Asia/Tokyo').id).toBe('tokyo');
  expect(inferCityFromTimezone('Asia/Calcutta').id).toBe('delhi');
  expect(inferCityFromTimezone('Invalid/Zone').id).toBe('tehran');
  expect(inferCityFromTimezone(undefined).id).toBe('tehran');
});

it('finds geographically nearest city via Haversine distance', () => {
  const nearTehran = findNearestCity(35.72, 51.4);
  expect(nearTehran.city.id).toBe('tehran');
  expect(nearTehran.distanceKm).toBeLessThan(5);

  const nearLondon = findNearestCity(51.5, -0.12);
  expect(nearLondon.city.id).toBe('london');
  expect(nearLondon.distanceKm).toBeLessThan(5);

  const nearMakkah = findNearestCity(21.42, 39.83);
  expect(nearMakkah.city.id).toBe('makkah');
  expect(nearMakkah.distanceKm).toBeLessThan(5);
});

it('matches English, Persian, Arabic, and country names with script normalization', () => {
  expect(searchCities('mashhad')[0]?.id).toBe('mashhad');
  expect(searchCities('مشهد')[0]?.id).toBe('mashhad');
  expect(searchCities('طهران')[0]?.id).toBe('tehran');
  expect(searchCities('برلين')[0]?.id).toBe('berlin');
  expect(searchCities('كرمانشاه')[0]?.id).toBe('kermanshah');
  expect(searchCities('تورونتو')[0]?.id).toBe('toronto');
  expect(searchCities('خرم آباد')[0]?.id).toBe('khorramabad');
});

it('prioritizes Iranian cities when preferredLocale is fa', () => {
  const emptyFa = searchCities('', 'fa');
  expect(emptyFa[0]?.isIranianCapital).toBe(true);
  const iranMatches = searchCities('iran', 'fa');
  expect(iranMatches.length).toBeGreaterThanOrEqual(31);
  expect(iranMatches[0]?.countryCode).toBe('IR');
});
