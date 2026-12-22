export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

interface WallClockParts extends CalendarDateParts {
  hour: number;
  minute: number;
  second: number;
}

/**
 * Ensures a valid Date instance, falling back to current time if invalid.
 *
 * @param {Date} [date] - Candidate date.
 * @returns {Date} Valid Date instance.
 */
export const getValidDate = (date?: Date): Date => {
  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    return date;
  }
  return new Date();
};

const getWallClockPartsInTimezone = (date: Date, timeZone: string): WallClockParts | null => {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const values: Record<string, number> = {};
    formatter.formatToParts(date).forEach((part) => {
      if (part.type !== 'literal') {
        values[part.type] = Number(part.value);
      }
    });
    return {
      year: values.year,
      month: values.month,
      day: values.day,
      hour: values.hour === 24 ? 0 : values.hour,
      minute: values.minute,
      second: values.second,
    };
  } catch {
    return null;
  }
};

/**
 * Computes the UTC offset in hours (including DST and fractional offsets) for an IANA timezone.
 *
 * @param {Date} date - Reference instant.
 * @param {string} timeZone - IANA timezone identifier (e.g. 'Asia/Tehran').
 * @returns {number} Offset from UTC in hours (e.g. 3.5, -5, 1).
 */
export const getTimezoneOffsetHours = (date: Date, timeZone: string): number => {
  const safeDate = getValidDate(date);
  const wall = getWallClockPartsInTimezone(safeDate, timeZone);
  if (!wall) {
    return -safeDate.getTimezoneOffset() / 60;
  }
  const asUtcMs = Date.UTC(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
    wall.second,
  );
  const actualUtcMs = Math.floor(safeDate.getTime() / 1000) * 1000;
  return Math.round((asUtcMs - actualUtcMs) / 60000) / 60;
};

/**
 * Extracts the Gregorian calendar date (year, month 1-12, day 1-31) in a target IANA timezone.
 *
 * @param {Date} date - Reference instant.
 * @param {string} [timeZone] - Target IANA timezone identifier.
 * @returns {CalendarDateParts} Calendar year, month (1-12), and day (1-31).
 */
export const getDatePartsInTimezone = (date: Date, timeZone?: string): CalendarDateParts => {
  const safeDate = getValidDate(date);
  if (timeZone) {
    const wall = getWallClockPartsInTimezone(safeDate, timeZone);
    if (wall) {
      return { year: wall.year, month: wall.month, day: wall.day };
    }
  }
  return {
    year: safeDate.getFullYear(),
    month: safeDate.getMonth() + 1,
    day: safeDate.getDate(),
  };
};

/**
 * Formats calendar date parts as an ISO date string "YYYY-MM-DD".
 *
 * @param {number} year - Full year.
 * @param {number} month - Month (1-12).
 * @param {number} day - Day (1-31).
 * @returns {string} ISO date string.
 */
export const formatDateIso = (year: number, month: number, day: number): string =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(
    2,
    '0',
  )}`;

/**
 * Returns the ISO calendar date string "YYYY-MM-DD" for an instant in the given timezone.
 *
 * @param {Date} date - Reference instant.
 * @param {string} [timeZone] - Target IANA timezone.
 * @returns {string} ISO date string in target timezone.
 */
export const getDateIsoInTimezone = (date: Date, timeZone?: string): string => {
  const { year, month, day } = getDatePartsInTimezone(date, timeZone);
  return formatDateIso(year, month, day);
};

/**
 * Formats a decimal hour value into 24-hour ASCII "HH:MM" format.
 *
 * @param {number} decimalHour - Decimal hour value.
 * @returns {string} Formatted "HH:MM" string or "--:--" if invalid.
 */
export const formatTime24 = (decimalHour: number): string => {
  if (typeof decimalHour !== 'number' || Number.isNaN(decimalHour)) {
    return '--:--';
  }
  const normMinutes = ((Math.round(decimalHour * 60.0) % 1440) + 1440) % 1440;
  const h = Math.floor(normMinutes / 60);
  const m = normMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Shifts a Gregorian calendar date by a whole number of days in UTC.
 *
 * @param {CalendarDateParts} parts - Base calendar date.
 * @param {number} deltaDays - Signed day delta.
 * @returns {CalendarDateParts} Shifted calendar date.
 */
export const shiftCalendarDate = (
  parts: CalendarDateParts,
  deltaDays: number,
): CalendarDateParts => {
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + deltaDays));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
};

/**
 * Resolves the timezone offset at local solar noon for a calendar date.
 *
 * @param {CalendarDateParts} parts - Calendar date.
 * @param {number} longitude - Observer longitude in degrees.
 * @param {string} timeZone - Target IANA timezone.
 * @returns {number} UTC offset in hours.
 */
export const getDayTimezoneOffset = (
  parts: CalendarDateParts,
  longitude: number,
  timeZone: string,
): number => {
  const approxNoonUtcMs =
    Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0) -
    Math.round((longitude / 15.0) * 3600000);
  return getTimezoneOffsetHours(new Date(approxNoonUtcMs), timeZone);
};

/**
 * Converts a calendar date, unwrapped local decimal hour, and UTC offset into epoch milliseconds.
 *
 * @param {CalendarDateParts} parts - Base calendar date.
 * @param {number} unwrappedHour - Unwrapped local decimal hour (may exceed 24 or be negative).
 * @param {number} tzOffsetHours - UTC offset in hours.
 * @returns {number} UTC epoch milliseconds.
 */
export const toTimestampMs = (
  parts: CalendarDateParts,
  unwrappedHour: number,
  tzOffsetHours: number,
): number => {
  const roundedTotalMinutes = Math.round(unwrappedHour * 60.0);
  const dayOffset = Math.floor(roundedTotalMinutes / 1440);
  const normMinutes = ((roundedTotalMinutes % 1440) + 1440) % 1440;
  return (
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day + dayOffset,
      Math.floor(normMinutes / 60),
      normMinutes % 60,
    ) - Math.round(tzOffsetHours * 3600 * 1000)
  );
};
