import type { PrayerTimeFormat } from '@/redux/slices/prayerTimes';
import { DEFAULT_CITY } from '@/utils/prayer/cities';
import {
  formatLocalizedCountdownParts,
  formatLocalizedPrayerTime,
  getFormattedHijriDate,
  getFormattedSecondaryDate,
} from '@/utils/prayer/dateFormatting';
import { computeDayPrayerSchedule, OBLIGATORY_PRAYER_KEYS } from '@/utils/prayer/prayerEngine';
import { getValidDate } from '@/utils/prayer/timezoneUtils';
import { ObligatoryPrayerKey, PrayerCalculationOptions } from '@/utils/prayer/types';

export {
  formatLocalizedCountdownParts,
  formatLocalizedPrayerTime,
  getFormattedHijriDate,
  getFormattedSecondaryDate,
} from '@/utils/prayer/dateFormatting';
export type { CountdownParts, HijriDateOptions } from '@/utils/prayer/dateFormatting';

export type TimeOfDayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface PrayerTimeMilestone {
  id: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nameKey: string;
  time: string;
  isNext?: boolean;
  isCurrent?: boolean;
}

export interface SpiritualTimeData {
  hijriDate: string;
  gregorianDate: string;
  nextPrayerName: string;
  nextPrayerRemaining: string;
  prayerMilestones: PrayerTimeMilestone[];
  isFriday: boolean;
  isNight: boolean;
  timeOfDay: TimeOfDayPeriod;
}

export interface DailySpiritualDataOptions extends Partial<PrayerCalculationOptions> {
  hijriOffsetDays?: number;
  timeFormat?: PrayerTimeFormat;
}

const OBLIGATORY_NAME_KEYS: Record<ObligatoryPrayerKey, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

/**
 * Checks if the given date (or current date) is Friday (Jumu'ah).
 *
 * @param {Date} [date] - Reference date.
 * @returns {boolean} True when the date falls on Friday.
 */
export const isFriday = (date: Date = new Date()): boolean => getValidDate(date).getDay() === 5;

/**
 * Checks if the current hour is evening/night (20:00 to 04:59).
 *
 * @param {Date} [date] - Reference date.
 * @returns {boolean} True when the hour is between 20:00 and 04:59.
 */
export const isNightTime = (date: Date = new Date()): boolean => {
  const hours = getValidDate(date).getHours();
  return hours >= 20 || hours < 5;
};

/**
 * Returns the current time of day period ('morning', 'afternoon', 'evening', or 'night').
 *
 * @param {Date} [date] - Reference date.
 * @returns {TimeOfDayPeriod} Current time-of-day bucket.
 */
export const getTimeOfDayPeriod = (date: Date = new Date()): TimeOfDayPeriod => {
  const hours = getValidDate(date).getHours();
  if (hours >= 5 && hours < 12) {
    return 'morning';
  }
  if (hours >= 12 && hours < 17) {
    return 'afternoon';
  }
  if (hours >= 17 && hours < 20) {
    return 'evening';
  }
  return 'night';
};

const formatLegacyCountdown = (remainingMs: number): string => {
  const { hours, minutes, isLessThanMinute } = formatLocalizedCountdownParts(remainingMs);
  if (isLessThanMinute) {
    return '< 1m';
  }
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
};

const resolveCalcOptions = (options?: DailySpiritualDataOptions): PrayerCalculationOptions => ({
  latitude: options?.latitude ?? DEFAULT_CITY.latitude,
  longitude: options?.longitude ?? DEFAULT_CITY.longitude,
  elevation: options?.elevation ?? DEFAULT_CITY.elevation,
  timeZone: options?.timeZone ?? DEFAULT_CITY.timeZone,
  method: options?.method ?? DEFAULT_CITY.defaultMethod,
  asrSchool: options?.asrSchool,
  highLatitudeRule: options?.highLatitudeRule,
  useElevationDip: options?.useElevationDip,
});

const mapObligatoryMilestones = (
  milestones: ReturnType<typeof computeDayPrayerSchedule>['milestones'],
  locale: string,
  timeFormat: PrayerTimeFormat,
): PrayerTimeMilestone[] => {
  const milestonesByKey = new Map(milestones.map((m) => [m.key, m]));
  return OBLIGATORY_PRAYER_KEYS.map((key) => {
    const computed = milestonesByKey.get(key);
    return {
      id: key,
      nameKey: OBLIGATORY_NAME_KEYS[key],
      time: computed ? formatLocalizedPrayerTime(computed.time24, locale, timeFormat) : '--:--',
      isNext: computed?.status === 'next',
      isCurrent: computed?.status === 'current',
    };
  });
};

/**
 * Computes astronomical daily prayer times and calendar metadata via the prayer engine.
 *
 * @param {Date} [date] - Reference instant.
 * @param {string} [locale] - Target locale code.
 * @param {DailySpiritualDataOptions} [options] - Optional coordinates, method, and format overrides.
 * @returns {SpiritualTimeData} Computed daily spiritual data and prayer milestones.
 */
export const getDailySpiritualData = (
  date?: Date,
  locale?: string,
  options?: DailySpiritualDataOptions,
): SpiritualTimeData => {
  const safeDate = getValidDate(date);
  const safeLocale = locale?.trim() || 'en';
  const calcOptions = resolveCalcOptions(options);
  const schedule = computeDayPrayerSchedule(safeDate, calcOptions);
  return {
    hijriDate: getFormattedHijriDate(safeDate, safeLocale, {
      hijriOffsetDays: options?.hijriOffsetDays,
      timeZone: calcOptions.timeZone,
    }),
    gregorianDate: getFormattedSecondaryDate(safeDate, safeLocale, calcOptions.timeZone),
    nextPrayerName: OBLIGATORY_NAME_KEYS[schedule.nextPrayerKey],
    nextPrayerRemaining: formatLegacyCountdown(schedule.nextPrayerRemainingMs),
    prayerMilestones: mapObligatoryMilestones(
      schedule.milestones,
      safeLocale,
      options?.timeFormat ?? 'auto',
    ),
    isFriday: isFriday(safeDate),
    isNight: isNightTime(safeDate),
    timeOfDay: getTimeOfDayPeriod(safeDate),
  };
};
