import { CALCULATION_METHODS, CalculationMethodParams } from './calculationMethods';
import {
  AstronomicalDayBundle,
  BuiltDay,
  evaluateDayScheduleBundle,
  MILESTONE_ORDER,
} from './prayerWindow';
import { computeRawDayPrayerHours } from './solarMath';
import {
  CalendarDateParts,
  formatDateIso,
  formatTime24,
  getDateIsoInTimezone,
  getDatePartsInTimezone,
  getDayTimezoneOffset,
  getValidDate,
  shiftCalendarDate,
  toTimestampMs,
} from './timezoneUtils';
import {
  AsrJuristicSchool,
  CalculationMethodId,
  DayPrayerComputation,
  HighLatitudeRule,
  MidnightMode,
  PrayerCalculationOptions,
  PrayerMilestoneKey,
} from './types';

export { formatJalaliDate, gregorianToHijri, gregorianToJalali } from './calendarUtils';
export { evaluateDayScheduleBundle, MILESTONE_ORDER, OBLIGATORY_PRAYER_KEYS } from './prayerWindow';
export type { AstronomicalDayBundle } from './prayerWindow';
export {
  formatDateIso,
  formatTime24,
  getDateIsoInTimezone,
  getDatePartsInTimezone,
  getTimezoneOffsetHours,
} from './timezoneUtils';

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

const buildDayComputation = (
  parts: CalendarDateParts,
  resolved: ResolvedOptions,
  tzOffsetOverride?: number,
): BuiltDay => {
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
 *
 * @param {number} year - Full Gregorian year.
 * @param {number} month - Month (1-12).
 * @param {number} day - Day of month (1-31).
 * @param {PrayerCalculationOptions} options - Coordinates, timezone, and method options.
 * @param {number} [tzOffsetOverride] - Optional fixed UTC offset in hours.
 * @returns {Record<PrayerMilestoneKey, string>} Formatted "HH:MM" strings for all 9 milestones.
 */
export const calculatePrayerTimesForDate = (
  year: number,
  month: number,
  day: number,
  options: PrayerCalculationOptions,
  tzOffsetOverride?: number,
): Record<PrayerMilestoneKey, string> => {
  const built = buildDayComputation(
    { year, month, day },
    resolveOptions(options),
    tzOffsetOverride,
  );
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
 *
 * @param {string} dateIso - Target calendar date in "YYYY-MM-DD" format.
 * @param {PrayerCalculationOptions} options - Location, timezone, and calculation method options.
 * @returns {AstronomicalDayBundle} Cached astronomical bundle for today, yesterday, and tomorrow.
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
    today: buildDayComputation(todayParts, resolved),
    yesterday: buildDayComputation(shiftCalendarDate(todayParts, -1), resolved),
    tomorrow: buildDayComputation(shiftCalendarDate(todayParts, 1), resolved),
  };
};

/**
 * Computes the complete prayer schedule, statuses, and countdown metadata for a given instant.
 *
 * @param {Date} now - Current instant.
 * @param {PrayerCalculationOptions} options - Location, timezone, and calculation method options.
 * @returns {DayPrayerComputation} Full schedule and active/next prayer state.
 */
export const computeDayPrayerSchedule = (
  now: Date,
  options: PrayerCalculationOptions,
): DayPrayerComputation => {
  const safeNow = getValidDate(now);
  const dateIso = getDateIsoInTimezone(safeNow, options.timeZone);
  return evaluateDayScheduleBundle(computeDayScheduleBundle(dateIso, options), safeNow);
};
