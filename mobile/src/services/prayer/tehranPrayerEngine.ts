/**
 * Backwards-compatible Prayer Engine Facade for Mobile & Native Widgets.
 *
 * Delegates all astronomical Jean Meeus solar math, high-latitude adjustments,
 * dynamic IANA timezone resolution, and multi-method calculations to the
 * unified zero-dependency engine in `./prayerEngine.ts` while preserving all
 * existing exported signatures and Persian formatting contracts.
 */

import { DEFAULT_CITY } from './iranianCities.ts';
import {
  buildDayComputation,
  calculatePrayerTimesForDate,
  formatDateIso,
  formatTime24,
  getDatePartsInTimezone,
  gregorianToJalali,
  MILESTONE_ORDER,
  shiftCalendarDate,
} from './prayerEngine.ts';
import { AsrJuristicSchool, CalculationMethodId, HighLatitudeRule } from './types.ts';
import type { PrayerCalculationOptions, PrayerMilestoneKey } from './types.ts';

export type { PrayerMilestoneKey };

export interface PrayerMilestone {
  key: PrayerMilestoneKey;
  nameFa: string;
  timestamp: number;
  timeFa: string;
}

export interface DayPrayerSchedule {
  dateIso: string;
  dateFa: string;
  milestones: PrayerMilestone[];
}

export interface DayScheduleOptions {
  timeZone?: string;
  method?: CalculationMethodId;
  asrSchool?: AsrJuristicSchool;
  highLatitudeRule?: HighLatitudeRule;
  elevation?: number;
  useElevationDip?: boolean;
}

export const PRAYER_NAMES_FA: Record<PrayerMilestoneKey, string> = {
  imsak: 'امساک',
  fajr: 'اذان صبح',
  sunrise: 'طلوع آفتاب',
  dhuhr: 'اذان ظهر',
  asr: 'اذان عصر',
  sunset: 'غروب آفتاب',
  maghrib: 'اذان مغرب',
  isha: 'اذان عشاء',
  midnight: 'نیمه‌شب شرعی',
};

const JALALI_MONTH_NAMES_FA = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

/**
 * Converts Western ASCII digits (0-9) to Persian digits (۰-۹).
 */
export function toPersianDigits(input: number | string): string {
  const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/[0-9]/g, (digit) => farsiDigits[parseInt(digit, 10)]);
}

export { gregorianToJalali };

/**
 * Formats a Gregorian date into Persian localized date text (e.g., "۱۲ مهر ۱۴۰۵").
 */
export function formatPersianDate(year: number, month: number, day: number): string {
  const { jy, jm, jd } = gregorianToJalali(year, month, day);
  return `${toPersianDigits(jd)} ${JALALI_MONTH_NAMES_FA[jm - 1]} ${toPersianDigits(jy)}`;
}

/**
 * Formats a decimal hour to 24-hour ASCII time string "HH:MM".
 */
export function formatTime(decimalHour: number): string {
  return formatTime24(decimalHour);
}

/**
 * Calculates prayer times for a specific calendar date.
 * Defaults to Tehran Geophysics parameters for full backwards compatibility.
 */
export function calculateTehranPrayers(
  year: number,
  month: number,
  day: number,
  lat: number = DEFAULT_CITY.latitude,
  lng: number = DEFAULT_CITY.longitude,
  tzOffset?: number,
  options?: DayScheduleOptions,
): Record<PrayerMilestoneKey, string> {
  const resolvedTzOffset = tzOffset === undefined && !options?.timeZone ? 3.5 : tzOffset;
  const calcOptions: PrayerCalculationOptions = {
    latitude: lat,
    longitude: lng,
    elevation: options?.elevation ?? 0,
    timeZone: options?.timeZone ?? 'Asia/Tehran',
    method: options?.method ?? CalculationMethodId.TEHRAN,
    asrSchool: options?.asrSchool ?? AsrJuristicSchool.STANDARD,
    highLatitudeRule: options?.highLatitudeRule ?? HighLatitudeRule.ANGLE_BASED,
    useElevationDip: options?.useElevationDip ?? false,
  };
  return calculatePrayerTimesForDate(year, month, day, calcOptions, resolvedTzOffset);
}

const buildMobileDaySchedule = (
  parts: { year: number; month: number; day: number },
  lat: number,
  lng: number,
  tzOffset?: number,
  options?: DayScheduleOptions,
): DayPrayerSchedule => {
  const resolvedTzOffset = tzOffset === undefined && !options?.timeZone ? 3.5 : tzOffset;
  const calcOptions: PrayerCalculationOptions = {
    latitude: lat,
    longitude: lng,
    elevation: options?.elevation ?? 0,
    timeZone: options?.timeZone ?? 'Asia/Tehran',
    method: options?.method ?? CalculationMethodId.TEHRAN,
    asrSchool: options?.asrSchool ?? AsrJuristicSchool.STANDARD,
    highLatitudeRule: options?.highLatitudeRule ?? HighLatitudeRule.ANGLE_BASED,
    useElevationDip: options?.useElevationDip ?? false,
  };

  const built = buildDayComputation(parts, calcOptions, resolvedTzOffset);
  const milestones: PrayerMilestone[] = MILESTONE_ORDER.map((key) => {
    const timeAscii = formatTime24(built.hours[key]);
    return {
      key,
      nameFa: PRAYER_NAMES_FA[key],
      timestamp: built.timestamps[key],
      timeFa: toPersianDigits(timeAscii),
    };
  });

  return {
    dateIso: formatDateIso(parts.year, parts.month, parts.day),
    dateFa: formatPersianDate(parts.year, parts.month, parts.day),
    milestones,
  };
};

/**
 * Computes full DayPrayerSchedule containing 9 localized milestones with UTC timestamps.
 */
export function computeDayPrayerSchedule(
  date: Date,
  lat: number = DEFAULT_CITY.latitude,
  lng: number = DEFAULT_CITY.longitude,
  tzOffset?: number,
  options?: DayScheduleOptions,
): DayPrayerSchedule {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const parts = options?.timeZone
    ? getDatePartsInTimezone(safeDate, options.timeZone)
    : {
        year: safeDate.getFullYear(),
        month: safeDate.getMonth() + 1,
        day: safeDate.getDate(),
      };
  return buildMobileDaySchedule(parts, lat, lng, tzOffset, options);
}

/**
 * Computes rolling 7-day schedule of DayPrayerSchedule objects.
 */
export function computeWeeklyPrayerSchedule(
  startDate: Date,
  lat: number = DEFAULT_CITY.latitude,
  lng: number = DEFAULT_CITY.longitude,
  tzOffset?: number,
  options?: DayScheduleOptions,
): DayPrayerSchedule[] {
  const safeStart =
    startDate instanceof Date && !Number.isNaN(startDate.getTime()) ? startDate : new Date();
  const baseParts = options?.timeZone
    ? getDatePartsInTimezone(safeStart, options.timeZone)
    : {
        year: safeStart.getFullYear(),
        month: safeStart.getMonth() + 1,
        day: safeStart.getDate(),
      };

  const schedule: DayPrayerSchedule[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dayParts = shiftCalendarDate(baseParts, i);
    schedule.push(buildMobileDaySchedule(dayParts, lat, lng, tzOffset, options));
  }
  return schedule;
}
