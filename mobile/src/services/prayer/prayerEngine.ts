import { CALCULATION_METHODS } from './calculationMethods.ts';
import type { CalculationMethodParams } from './calculationMethods.ts';
import { evaluateDayScheduleBundle, MILESTONE_ORDER } from './prayerWindow.ts';
import type { AstronomicalDayBundle, BuiltDay } from './prayerWindow.ts';
import { computeRawDayPrayerHours } from './solarMath.ts';
import {
  formatDateIso,
  formatTime24,
  getDateIsoInTimezone,
  getDatePartsInTimezone,
  getDayTimezoneOffset,
  getValidDate,
  shiftCalendarDate,
  toTimestampMs,
} from './timezoneUtils.ts';
import type { CalendarDateParts } from './timezoneUtils.ts';
import { AsrJuristicSchool, CalculationMethodId, HighLatitudeRule, MidnightMode } from './types.ts';
import type {
  DayPrayerComputation,
  PrayerCalculationOptions,
  PrayerMilestoneKey,
} from './types.ts';

export { formatJalaliDate, gregorianToHijri, gregorianToJalali } from './calendarUtils.ts';
export {
  evaluateDayScheduleBundle,
  MILESTONE_ORDER,
  OBLIGATORY_PRAYER_KEYS,
} from './prayerWindow.ts';
export type { AstronomicalDayBundle, BuiltDay } from './prayerWindow.ts';
export {
  formatDateIso,
  formatTime24,
  getDateIsoInTimezone,
  getDatePartsInTimezone,
  getDayTimezoneOffset,
  getTimezoneOffsetHours,
  shiftCalendarDate,
  toTimestampMs,
} from './timezoneUtils.ts';

interface ResolvedOptions {
  latitude: number;
  longitude: number;
  elevation: number;
  timeZone: string;
  method: CalculationMethodId;
  methodParams: CalculationMethodParams;
  asrSchool: AsrJuristicSchool;
  highLatitudeRule: HighLatitudeRule;
  useElevationDip: boolean;
}

const resolveOptions = (options: PrayerCalculationOptions): ResolvedOptions => {
  const method = options.method ?? CalculationMethodId.TEHRAN;
  return {
    latitude: options.latitude,
    longitude: options.longitude,
    elevation: options.elevation ?? 0,
    timeZone: options.timeZone,
    method,
    methodParams: CALCULATION_METHODS[method],
    asrSchool: options.asrSchool ?? AsrJuristicSchool.STANDARD,
    highLatitudeRule: options.highLatitudeRule ?? HighLatitudeRule.ANGLE_BASED,
    useElevationDip: options.useElevationDip ?? false,
  };
};

export const buildDayComputation = (
  parts: CalendarDateParts,
  options: PrayerCalculationOptions,
  tzOffsetOverride?: number,
): BuiltDay => {
  const resolved = resolveOptions(options);
  const tzOffsetHours =
    tzOffsetOverride ?? getDayTimezoneOffset(parts, resolved.longitude, resolved.timeZone);
  const nextParts = shiftCalendarDate(parts, 1);
  const nextTzOffset =
    tzOffsetOverride ?? getDayTimezoneOffset(nextParts, resolved.longitude, resolved.timeZone);
  const todayRaw = computeRawDayPrayerHours({ ...resolved, ...parts, tzOffsetHours });
  const nextRaw = computeRawDayPrayerHours({
    ...resolved,
    ...nextParts,
    tzOffsetHours: nextTzOffset,
  });
  const nextAnchor =
    resolved.methodParams.midnightMode === MidnightMode.JAFARI ? nextRaw.fajr : nextRaw.sunrise;
  const midnight = (todayRaw.sunset + (nextAnchor - (nextTzOffset - tzOffsetHours) + 24.0)) / 2.0;
  const hours: Record<PrayerMilestoneKey, number> = { ...todayRaw, midnight };
  const timestamps = {} as Record<PrayerMilestoneKey, number>;
  MILESTONE_ORDER.forEach((key) => {
    timestamps[key] = toTimestampMs(parts, hours[key], tzOffsetHours);
  });
  return {
    dateIso: formatDateIso(parts.year, parts.month, parts.day),
    tzOffsetHours,
    hours,
    timestamps,
  };
};

/**
 * Calculates formatted 24-hour "HH:MM" prayer times for a specific calendar date.
 */
export const calculatePrayerTimesForDate = (
  year: number,
  month: number,
  day: number,
  options: PrayerCalculationOptions,
  tzOffsetOverride?: number,
): Record<PrayerMilestoneKey, string> => {
  const built = buildDayComputation({ year, month, day }, options, tzOffsetOverride);
  const result = {} as Record<PrayerMilestoneKey, string>;
  MILESTONE_ORDER.forEach((key) => {
    result[key] = formatTime24(built.hours[key]);
  });
  return result;
};

const parseDateIso = (dateIso: string, fallbackTimeZone: string): CalendarDateParts => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) {
    return getDatePartsInTimezone(new Date(), fallbackTimeZone);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
};

/**
 * Computes the astronomical prayer timestamps for a calendar date and its adjacent days.
 */
export const computeDayScheduleBundle = (
  dateIso: string,
  options: PrayerCalculationOptions,
): AstronomicalDayBundle => {
  const resolved = resolveOptions(options);
  const todayParts = parseDateIso(dateIso, resolved.timeZone);
  return {
    dateIso: formatDateIso(todayParts.year, todayParts.month, todayParts.day),
    timeZone: resolved.timeZone,
    method: resolved.method,
    asrSchool: resolved.asrSchool,
    today: buildDayComputation(todayParts, options),
    yesterday: buildDayComputation(shiftCalendarDate(todayParts, -1), options),
    tomorrow: buildDayComputation(shiftCalendarDate(todayParts, 1), options),
  };
};

/**
 * Computes the complete prayer schedule, statuses, and countdown metadata for a given instant.
 */
export const computeDayPrayerSchedule = (
  now: Date,
  options: PrayerCalculationOptions,
): DayPrayerComputation => {
  const safeNow = getValidDate(now);
  const dateIso = getDateIsoInTimezone(safeNow, options.timeZone);
  return evaluateDayScheduleBundle(computeDayScheduleBundle(dateIso, options), safeNow);
};
