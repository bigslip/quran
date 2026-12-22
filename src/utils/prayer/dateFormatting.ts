import { formatJalaliDate, gregorianToHijri } from './calendarUtils';
import { getValidDate } from './timezoneUtils';

import type { PrayerTimeFormat } from '@/redux/slices/prayerTimes';
import { LANG_LOCALE_MAP, toLocalizedNumber } from '@/utils/locale';

export interface CountdownParts {
  hours: number;
  minutes: number;
  isLessThanMinute: boolean;
}

export interface HijriDateOptions {
  hijriOffsetDays?: number;
  timeZone?: string;
}

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Thani',
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qadah',
  'Dhu al-Hijjah',
];

const resolveFullLocale = (locale?: string): string => {
  const safeLocale = locale?.trim() || 'en';
  return LANG_LOCALE_MAP[safeLocale] ?? safeLocale;
};

const formatAlgorithmicHijri = (date: Date, locale: string, timeZone?: string): string => {
  const { hy, hm, hd } = gregorianToHijri(date, timeZone);
  const monthName = HIJRI_MONTHS_EN[hm - 1] ?? HIJRI_MONTHS_EN[0];
  const dayStr = toLocalizedNumber(hd, locale, false, { useGrouping: false });
  const yearStr = toLocalizedNumber(hy, locale, false, { useGrouping: false });
  return `${dayStr} ${monthName} ${yearStr} AH`;
};

/**
 * Formats the Islamic Lunar Hijri date with optional day offset and algorithmic fallback.
 *
 * @param {Date} [date] - Reference date.
 * @param {string} [locale] - Target locale code.
 * @param {HijriDateOptions} [options] - Optional day offset and IANA timezone.
 * @returns {string} Localized Hijri date string.
 */
export const getFormattedHijriDate = (
  date?: Date,
  locale?: string,
  options?: HijriDateOptions,
): string => {
  const offsetDays = Number.isFinite(options?.hijriOffsetDays) ? options.hijriOffsetDays : 0;
  const adjustedDate = new Date(getValidDate(date).getTime() + offsetDays * MS_PER_DAY);
  const safeLocale = locale?.trim() || 'en';
  const baseLocale = safeLocale.startsWith('ar') ? 'ar-SA' : resolveFullLocale(safeLocale);
  const formatOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(options?.timeZone && { timeZone: options.timeZone }),
  };
  try {
    return new Intl.DateTimeFormat(`${baseLocale}-u-ca-islamic-umalqura`, formatOptions).format(
      adjustedDate,
    );
  } catch {
    return formatAlgorithmicHijri(adjustedDate, safeLocale, options?.timeZone);
  }
};

const formatPersianSecondaryDate = (date: Date, locale: string, timeZone?: string): string => {
  try {
    const formatted = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(timeZone && { timeZone }),
    }).format(date);
    if (formatted && !/[12][09]\d{2}|[۱۲][۰۹][۰-۹]{2}/.test(formatted)) {
      return formatted;
    }
  } catch {
    return formatJalaliDate(date, locale, timeZone);
  }
  return formatJalaliDate(date, locale, timeZone);
};

/**
 * Formats the secondary calendar date: Solar Hijri (Jalali) for Persian, Gregorian otherwise.
 *
 * @param {Date} [date] - Reference date.
 * @param {string} [locale] - Target locale code.
 * @param {string} [timeZone] - Optional IANA timezone.
 * @returns {string} Formatted secondary date string.
 */
export const getFormattedSecondaryDate = (
  date?: Date,
  locale?: string,
  timeZone?: string,
): string => {
  const safeDate = getValidDate(date);
  const safeLocale = locale?.trim() || 'en';
  if (safeLocale.startsWith('fa')) {
    return formatPersianSecondaryDate(safeDate, safeLocale, timeZone);
  }
  const gregorianOptions: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(timeZone && { timeZone }),
  };
  try {
    return new Intl.DateTimeFormat(resolveFullLocale(safeLocale), gregorianOptions).format(
      safeDate,
    );
  } catch {
    return new Intl.DateTimeFormat('en-US', gregorianOptions).format(safeDate);
  }
};

/**
 * Formats a 24-hour "HH:MM" prayer time string according to locale and time-format preference.
 *
 * @param {string} time24 - Prayer time in "HH:MM" 24-hour format.
 * @param {string} [locale] - Target locale code.
 * @param {PrayerTimeFormat} [timeFormat] - 'auto', '12h', or '24h'.
 * @returns {string} Localized time string, or '--:--' for invalid input.
 */
export const formatLocalizedPrayerTime = (
  time24: string,
  locale: string = 'en',
  timeFormat: PrayerTimeFormat = 'auto',
): string => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24?.trim() ?? '');
  if (!match) {
    return '--:--';
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) {
    return '--:--';
  }
  const safeLocale = locale?.trim() || 'en';
  const utcDate = new Date(Date.UTC(2000, 0, 1, hours, minutes));
  const options: Intl.DateTimeFormatOptions = {
    minute: '2-digit',
    timeZone: 'UTC',
    ...(timeFormat === '12h' && { hour: 'numeric', hour12: true }),
    ...(timeFormat === '24h' && { hour: '2-digit', hourCycle: 'h23' }),
    ...(timeFormat === 'auto' && { hour: '2-digit' }),
  };
  try {
    return new Intl.DateTimeFormat(resolveFullLocale(safeLocale), options).format(utcDate);
  } catch {
    const formattedHours = toLocalizedNumber(hours, safeLocale, true);
    const formattedMinutes = toLocalizedNumber(minutes, safeLocale, true);
    return `${formattedHours}:${formattedMinutes}`;
  }
};

/**
 * Splits a remaining countdown duration in milliseconds into structured hours and minutes.
 *
 * @param {number} remainingMs - Remaining duration in milliseconds.
 * @returns {CountdownParts} Hours, minutes, and sub-minute flag for localized rendering.
 */
export const formatLocalizedCountdownParts = (remainingMs: number): CountdownParts => {
  const safeMs = Number.isFinite(remainingMs) && remainingMs > 0 ? remainingMs : 0;
  const totalMinutes = Math.floor(safeMs / MS_PER_MINUTE);
  if (totalMinutes < 1) {
    return { hours: 0, minutes: 0, isLessThanMinute: true };
  }
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    isLessThanMinute: false,
  };
};
