import { getDatePartsInTimezone } from './timezoneUtils';
import { HijriDate, JalaliDate } from './types';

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

const JALALI_MONTH_NAMES_EN = [
  'Farvardin',
  'Ordibehesht',
  'Khordad',
  'Tir',
  'Mordad',
  'Shahrivar',
  'Mehr',
  'Aban',
  'Azar',
  'Dey',
  'Bahman',
  'Esfand',
];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

const toPersianDigits = (input: number | string): string =>
  String(input).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)]);

/**
 * Converts a Gregorian calendar date (gy, gm 1-12, gd 1-31) to Solar Hijri (Jalali).
 *
 * @param {number} gy - Gregorian year.
 * @param {number} gm - Gregorian month (1-12).
 * @param {number} gd - Gregorian day (1-31).
 * @returns {JalaliDate} Solar Hijri year, month (1-12), and day (1-31).
 */
export const gregorianToJalali = (gy: number, gm: number, gd: number): JalaliDate => {
  const gregorianMonthDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gregorianMonthDays[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
};

/**
 * Formats a Date into Solar Hijri (Jalali) text localized for Persian or Latin script.
 *
 * @param {Date} date - Reference date.
 * @param {string} [locale] - Locale code (defaults to 'fa').
 * @param {string} [timeZone] - Optional target IANA timezone.
 * @returns {string} Formatted Solar Hijri date string.
 */
export const formatJalaliDate = (date: Date, locale?: string, timeZone?: string): string => {
  const resolvedLocale = locale ?? 'fa';
  const { year, month, day } = getDatePartsInTimezone(date, timeZone);
  const { jy, jm, jd } = gregorianToJalali(year, month, day);
  if (resolvedLocale.startsWith('fa')) {
    return `${toPersianDigits(jd)} ${JALALI_MONTH_NAMES_FA[jm - 1]} ${toPersianDigits(jy)}`;
  }
  return `${jd} ${JALALI_MONTH_NAMES_EN[jm - 1]} ${jy}`;
};

/**
 * Converts a Date to Islamic Lunar Hijri coordinates using the Kuwaiti algorithmic approximation.
 *
 * @param {Date} [date] - Reference date.
 * @param {string} [timeZone] - Optional target IANA timezone.
 * @returns {HijriDate} Islamic Hijri year, month (1-12), and day (1-30).
 */
export const gregorianToHijri = (date?: Date, timeZone?: string): HijriDate => {
  const { year, month, day } = getDatePartsInTimezone(date ?? new Date(), timeZone);
  let m = month;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) {
    b = 0;
  }
  if (y === 1582 && (m > 10 || (m === 10 && day > 4))) {
    b = -10;
  }
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
  const iyear = 10631.0 / 30.0;
  const shift1 = 8.01 / 60.0;
  let z = jd - 1948084;
  const cyc = Math.floor(z / 10631.0);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const hy = 30 * cyc + j;
  z -= Math.floor(j * iyear + shift1);
  const rawMonth = Math.floor((z + 28.5001) / 29.5);
  const hm = rawMonth === 13 ? 12 : rawMonth;
  const hd = Math.max(1, Math.min(30, z - Math.floor(29.5001 * hm - 29)));
  return { hy, hm, hd };
};
