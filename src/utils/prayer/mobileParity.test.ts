/* eslint-disable react-func/max-lines-per-function */
// @vitest-environment node
import fs from 'fs';
import path from 'path';

import { describe, expect, it } from 'vitest';

import { ALL_CITIES as WEB_ALL_CITIES, getCityById as getWebCityById } from './cities';
import {
  calculatePrayerTimesForDate as webCalculatePrayerTimesForDate,
  computeDayPrayerSchedule as webComputeDayPrayerSchedule,
} from './prayerEngine';
import {
  AsrJuristicSchool,
  CityLocation,
  DayPrayerComputation,
  HighLatitudeRule,
  PrayerCalculationOptions,
  PrayerMilestoneKey,
} from './types';

interface MobilePrayerEngineModule {
  calculatePrayerTimesForDate: (
    year: number,
    month: number,
    day: number,
    options: PrayerCalculationOptions,
    tzOffsetOverride?: number,
  ) => Record<PrayerMilestoneKey, string>;
  computeDayPrayerSchedule: (now: Date, options: PrayerCalculationOptions) => DayPrayerComputation;
}

interface MobileCitiesModule {
  ALL_CITIES: CityLocation[];
  getCityById: (id: string) => CityLocation | undefined;
}

type ParityTuple = [
  label: string,
  cityId: string,
  year: number,
  month: number,
  day: number,
  overrides?: Partial<PrayerCalculationOptions>,
];

const mobileEnginePath = path.resolve(process.cwd(), 'mobile/src/services/prayer/prayerEngine.ts');
const mobileCitiesPath = path.resolve(process.cwd(), 'mobile/src/services/prayer/cities.ts');
const hasMobileDir = fs.existsSync(mobileEnginePath) && fs.existsSync(mobileCitiesPath);

const loadMobileModules = async (): Promise<{
  engine: MobilePrayerEngineModule;
  cities: MobileCitiesModule;
}> => {
  const engine = (await import(mobileEnginePath)) as MobilePrayerEngineModule;
  const cities = (await import(mobileCitiesPath)) as MobileCitiesModule;
  return { engine, cities };
};

const REFERENCE_CASES: ParityTuple[] = [
  ['Tehran Nowruz', 'tehran', 2024, 3, 20],
  ['Tehran Summer Solstice', 'tehran', 2024, 6, 21],
  ['Tehran Winter Solstice', 'tehran', 2024, 12, 21],
  ['Mashhad Autumn', 'mashhad', 2026, 10, 4],
  ['Mashhad Elevation Dip', 'mashhad', 2026, 6, 21, { useElevationDip: true }],
  ['London MWL Winter', 'london', 2026, 1, 15],
  ['London MWL Summer', 'london', 2026, 6, 21],
  ['New York ISNA DST Spring', 'new-york', 2026, 3, 8],
  ['New York ISNA Summer', 'new-york', 2026, 7, 15],
  ['Makkah Umm al-Qura', 'makkah', 2026, 10, 4],
  [
    'Stockholm Angle-Based',
    'stockholm',
    2026,
    6,
    21,
    { highLatitudeRule: HighLatitudeRule.ANGLE_BASED },
  ],
  [
    'Stockholm Mid-Night',
    'stockholm',
    2026,
    6,
    21,
    { highLatitudeRule: HighLatitudeRule.MIDDLE_OF_NIGHT },
  ],
  ['Karachi Hanafi', 'karachi', 2026, 5, 10, { asrSchool: AsrJuristicSchool.HANAFI }],
  ['Cairo Egypt', 'cairo', 2026, 9, 22],
  ['Istanbul Turkey', 'istanbul', 2026, 4, 12],
];

const LIVE_INSTANTS = [
  { cityId: 'tehran', iso: '2026-10-04T06:30:00Z' },
  { cityId: 'tehran', iso: '2026-10-04T20:15:00Z' },
  { cityId: 'mashhad', iso: '2026-06-21T00:05:00Z' },
  { cityId: 'london', iso: '2026-06-21T23:10:00Z' },
  { cityId: 'new-york', iso: '2026-03-08T16:00:00Z' },
];

describe.skipIf(!hasMobileDir)('Web <-> Mobile Prayer Engine & City Catalog Parity', () => {
  it('maintains identical city catalog entries between Web and Mobile', async () => {
    const { cities: mobileCities } = await loadMobileModules();
    expect(mobileCities.ALL_CITIES.length).toBe(WEB_ALL_CITIES.length);

    WEB_ALL_CITIES.forEach((webCity) => {
      const mobileCity = mobileCities.getCityById(webCity.id);
      expect(mobileCity).toMatchObject({
        nameEn: webCity.nameEn,
        nameFa: webCity.nameFa,
        countryCode: webCity.countryCode,
        latitude: webCity.latitude,
        longitude: webCity.longitude,
        elevation: webCity.elevation,
        timeZone: webCity.timeZone,
        defaultMethod: webCity.defaultMethod,
      });
    });
  });

  it.each(REFERENCE_CASES)(
    'matches 9-milestone times for %s',
    async (label, cityId, year, month, day, overrides) => {
      const { engine: mobileEngine } = await loadMobileModules();
      const city = getWebCityById(cityId)!;
      expect(label.length).toBeGreaterThan(0);
      const options: PrayerCalculationOptions = {
        latitude: city.latitude,
        longitude: city.longitude,
        elevation: city.elevation,
        timeZone: city.timeZone,
        method: city.defaultMethod,
        asrSchool: AsrJuristicSchool.STANDARD,
        highLatitudeRule: HighLatitudeRule.ANGLE_BASED,
        useElevationDip: false,
        ...overrides,
      };

      expect(mobileEngine.calculatePrayerTimesForDate(year, month, day, options)).toEqual(
        webCalculatePrayerTimesForDate(year, month, day, options),
      );
    },
  );

  it('matches live schedules, timestamps, statuses, and rollovers across instants', async () => {
    const { engine: mobileEngine } = await loadMobileModules();
    LIVE_INSTANTS.forEach(({ cityId, iso }) => {
      const city = getWebCityById(cityId)!;
      const now = new Date(iso);
      const options: PrayerCalculationOptions = {
        latitude: city.latitude,
        longitude: city.longitude,
        elevation: city.elevation,
        timeZone: city.timeZone,
        method: city.defaultMethod,
      };
      expect(mobileEngine.computeDayPrayerSchedule(now, options)).toEqual(
        webComputeDayPrayerSchedule(now, options),
      );
    });
  });
});
