/**
 * Prayer Sanctuary Screen Contracts, Milestones & Localization Helpers.
 *
 * Provides shared contracts, milestone metadata, Hijri/Solar date formatting,
 * calculation method labels, and rollover-safe prayer countdown calculations
 * for the Daily Prayer Sanctuary screen.
 */

import { DEFAULT_CITY, getCityById } from './cities.ts';
import {
  getDatePartsInTimezone,
  gregorianToHijri as engineGregorianToHijri,
} from './prayerEngine.ts';
import {
  computeDayPrayerSchedule,
  formatPersianDate,
  toPersianDigits,
} from './tehranPrayerEngine.ts';
import type {
  DayPrayerSchedule,
  PrayerMilestone,
  PrayerMilestoneKey,
} from './tehranPrayerEngine.ts';
import { CalculationMethodId } from './types.ts';
import type { CityLocation } from './types.ts';

export const PRAYER_STORAGE_CITY_KEY = 'quran_selected_city_id';
export const PRAYER_STORAGE_METHOD_KEY = 'quran_prayer_calculation_method';

export const CALCULATION_METHOD_ORDER: CalculationMethodId[] = [
  CalculationMethodId.TEHRAN,
  CalculationMethodId.JAFARI,
  CalculationMethodId.MWL,
  CalculationMethodId.ISNA,
  CalculationMethodId.UMM_AL_QURA,
  CalculationMethodId.EGYPT,
  CalculationMethodId.KARACHI,
  CalculationMethodId.TURKEY,
];

export const CALCULATION_METHOD_LABELS_FA: Record<CalculationMethodId, string> = {
  [CalculationMethodId.TEHRAN]: 'دانشگاه تهران',
  [CalculationMethodId.JAFARI]: 'مؤسسه لواء قم (جعفری)',
  [CalculationMethodId.MWL]: 'رابطه عالم اسلامی',
  [CalculationMethodId.ISNA]: 'انجمن اسلامی آمریکای شمالی',
  [CalculationMethodId.UMM_AL_QURA]: 'ام‌القری (مکه)',
  [CalculationMethodId.EGYPT]: 'هیئت مساحی مصر',
  [CalculationMethodId.KARACHI]: 'دانشگاه علوم اسلامی کراچی',
  [CalculationMethodId.TURKEY]: 'دیانت ترکیه',
};

const VALID_METHOD_IDS = new Set<string>(Object.values(CalculationMethodId));

/**
 * Resolves a persisted calculation method string ('AUTO' or CalculationMethodId)
 * to a concrete CalculationMethodId using the city's default method as fallback.
 */
export function resolveCalculationMethod(
  storedMethod: string | null | undefined,
  city: CityLocation = DEFAULT_CITY,
): CalculationMethodId {
  if (storedMethod && VALID_METHOD_IDS.has(storedMethod)) {
    return storedMethod as CalculationMethodId;
  }
  return city.defaultMethod ?? CalculationMethodId.TEHRAN;
}

export interface MilestoneMeta {
  key: PrayerMilestoneKey;
  titleFa: string;
  subtitleFa: string;
  iconName: string;
}

export const PRAYER_MILESTONES_ORDER: PrayerMilestoneKey[] = [
  'imsak',
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'sunset',
  'maghrib',
  'isha',
  'midnight',
];

export const PRAYER_MILESTONES_META: Record<PrayerMilestoneKey, MilestoneMeta> = {
  imsak: {
    key: 'imsak',
    titleFa: 'امساک',
    subtitleFa: 'پایان وقت سحری',
    iconName: 'Moon',
  },
  fajr: {
    key: 'fajr',
    titleFa: 'اذان صبح',
    subtitleFa: 'آغاز وقت نماز صبح',
    iconName: 'Sunrise',
  },
  sunrise: {
    key: 'sunrise',
    titleFa: 'طلوع آفتاب',
    subtitleFa: 'پایان وقت نماز صبح',
    iconName: 'SunMedium',
  },
  dhuhr: {
    key: 'dhuhr',
    titleFa: 'اذان ظهر',
    subtitleFa: 'آغاز وقت ظهرین',
    iconName: 'Sun',
  },
  asr: {
    key: 'asr',
    titleFa: 'اذان عصر',
    subtitleFa: 'فضیلت نماز عصر',
    iconName: 'SunDim',
  },
  sunset: {
    key: 'sunset',
    titleFa: 'غروب آفتاب',
    subtitleFa: 'غروب ظاهری خورشید',
    iconName: 'Sunset',
  },
  maghrib: {
    key: 'maghrib',
    titleFa: 'اذان مغرب',
    subtitleFa: 'آغاز وقت عشائین و افطار',
    iconName: 'CloudMoon',
  },
  isha: {
    key: 'isha',
    titleFa: 'اذان عشا',
    subtitleFa: 'فضیلت نماز عشا',
    iconName: 'MoonStar',
  },
  midnight: {
    key: 'midnight',
    titleFa: 'نیمه‌شب شرعی',
    subtitleFa: 'پایان وقت نماز عشا',
    iconName: 'Sparkles',
  },
};

export const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
  'شنبه',
];

export const ISLAMIC_MONTH_NAMES_FA = [
  'محرم',
  'صفر',
  'ربیع‌الاول',
  'ربیع‌الثانی',
  'جمادی‌الاول',
  'جمادی‌الثانی',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذی‌القعده',
  'ذی‌الحجه',
];

export const PRAYER_SCREEN_CONTRACTS = {
  headerTitle: 'اوقات شرعی',
  cityModalTitle: 'انتخاب شهر و روش محاسبه',
  citySearchPlaceholder: 'جستجوی شهر (ایران و جهان)...',
  minTouchTarget: 44,
  cardBorderRadius: 16,
  testIDs: {
    screen: 'prayer-sanctuary-screen',
    backButton: 'prayer-back-button',
    citySelector: 'prayer-city-selector',
    countdownCard: 'prayer-countdown-card',
    milestoneGrid: 'prayer-milestone-grid',
    milestones: {
      imsak: 'prayer-milestone-imsak',
      fajr: 'prayer-milestone-fajr',
      sunrise: 'prayer-milestone-sunrise',
      dhuhr: 'prayer-milestone-dhuhr',
      asr: 'prayer-milestone-asr',
      sunset: 'prayer-milestone-sunset',
      maghrib: 'prayer-milestone-maghrib',
      isha: 'prayer-milestone-isha',
      midnight: 'prayer-milestone-midnight',
    },
  },
} as const;

/**
 * Formats a Gregorian date into full Persian solar date with weekday (e.g. "یکشنبه ۱۲ مهر ۱۴۰۵").
 */
export function formatSolarFullDateFa(date: Date = new Date(), timeZone?: string): string {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const { year, month, day } = getDatePartsInTimezone(safeDate, timeZone);
  const weekdayIdx = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const weekday = PERSIAN_WEEKDAYS[weekdayIdx];
  const solarDate = formatPersianDate(year, month, day);
  return `${weekday} ${solarDate}`;
}

/**
 * Converts Gregorian date to Islamic Lunar Hijri coordinates (Kuwaiti algorithmic approximation).
 */
export function gregorianToHijri(
  date: Date = new Date(),
  timeZone?: string,
): { hy: number; hm: number; hd: number } {
  return engineGregorianToHijri(date, timeZone);
}

/**
 * Formats a Gregorian date into localized Persian Islamic Hijri date (e.g. "۲۳ ربیع‌الثانی ۱۴۴۸ ه‍.ق.").
 */
export function formatHijriDateFa(date: Date = new Date(), timeZone?: string): string {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  try {
    const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    });
    const formatted = formatter.format(safeDate);
    if (formatted && formatted.length > 3) {
      return formatted;
    }
  } catch {
    // Fall back to algorithmic calculation
  }

  const { hy, hm, hd } = gregorianToHijri(safeDate, timeZone);
  const monthName = ISLAMIC_MONTH_NAMES_FA[Math.max(0, Math.min(11, hm - 1))];
  return `${toPersianDigits(hd)} ${monthName} ${toPersianDigits(hy)} ه‍.ق.`;
}

export interface NextPrayerInfo {
  milestone: PrayerMilestone;
  previousMilestone: PrayerMilestone;
  remainingMs: number;
  countdownFa: string;
  progressFraction: number;
}

export interface AdjacentPrayerSchedules {
  yesterdaySchedule?: DayPrayerSchedule;
  tomorrowSchedule?: DayPrayerSchedule;
}

/**
 * Computes the upcoming next prayer milestone and remaining countdown from the current time.
 * Accepts optional yesterday/tomorrow schedules to handle post-midnight Sharia midnight
 * and post-midnight rollover to real tomorrow's Imsak without +24h approximation drift.
 */
export function getNextPrayerMilestone(
  schedule: DayPrayerSchedule,
  now: Date = new Date(),
  adjacentSchedules?: AdjacentPrayerSchedules,
): NextPrayerInfo {
  const nowMs = (now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()).getTime();
  const milestones = schedule.milestones;

  if (!milestones || milestones.length === 0) {
    const fallback = computeDayPrayerSchedule(now).milestones[0];
    return {
      milestone: fallback,
      previousMilestone: fallback,
      remainingMs: 0,
      countdownFa: 'هم‌اکنون',
      progressFraction: 1,
    };
  }

  const yesterdayMilestones = adjacentSchedules?.yesterdaySchedule?.milestones;
  const yesterdayMidnight = yesterdayMilestones?.find((m) => m.key === 'midnight');
  const todayFirst = milestones[0];

  let nextMilestone: PrayerMilestone;
  let prevMilestone: PrayerMilestone;

  if (
    yesterdayMidnight &&
    nowMs < yesterdayMidnight.timestamp &&
    yesterdayMidnight.timestamp < todayFirst.timestamp
  ) {
    // Between 00:00 and yesterday's post-midnight Sharia midnight
    nextMilestone = yesterdayMidnight;
    const yesterdayIsha =
      yesterdayMilestones?.find((m) => m.key === 'isha') ??
      yesterdayMilestones?.[Math.max(0, yesterdayMilestones.length - 2)] ??
      yesterdayMidnight;
    prevMilestone = yesterdayIsha;
  } else {
    // Find first milestone strictly in the future
    const nextIdx = milestones.findIndex((m) => m.timestamp > nowMs);

    if (nextIdx === -1) {
      // After all of today's milestones (after Sharia midnight)
      const tomorrowFirst = adjacentSchedules?.tomorrowSchedule?.milestones?.[0];
      nextMilestone = tomorrowFirst ?? {
        ...milestones[0],
        timestamp: milestones[0].timestamp + 24 * 3600 * 1000,
      };
      prevMilestone = milestones[milestones.length - 1];
    } else if (nextIdx === 0) {
      nextMilestone = milestones[0];
      const lastMilestone = milestones[milestones.length - 1];
      prevMilestone = yesterdayMidnight ?? {
        ...lastMilestone,
        timestamp: lastMilestone.timestamp - 24 * 3600 * 1000,
      };
    } else {
      nextMilestone = milestones[nextIdx];
      prevMilestone = milestones[nextIdx - 1];
    }
  }

  const remainingMs = Math.max(0, nextMilestone.timestamp - nowMs);
  const totalWindow = Math.max(1, nextMilestone.timestamp - prevMilestone.timestamp);
  const elapsed = Math.max(0, nowMs - prevMilestone.timestamp);
  const progressFraction = Math.min(1, Math.max(0, elapsed / totalWindow));

  const countdownFa = formatCountdownFa(remainingMs, nextMilestone.nameFa);

  return {
    milestone: nextMilestone,
    previousMilestone: prevMilestone,
    remainingMs,
    countdownFa,
    progressFraction,
  };
}

/**
 * Formats remaining duration into Persian text (e.g. "۴۲ دقیقه تا اذان ظهر").
 */
export function formatCountdownFa(remainingMs: number, prayerNameFa: string): string {
  if (remainingMs <= 0) {
    return 'هم‌اکنون';
  }

  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(minutes)} دقیقه تا ${prayerNameFa}`;
  }
  if (hours > 0 && minutes === 0) {
    return `${toPersianDigits(hours)} ساعت تا ${prayerNameFa}`;
  }
  if (hours === 0 && minutes > 0) {
    return `${toPersianDigits(minutes)} دقیقه تا ${prayerNameFa}`;
  }
  return `کمتر از یک دقیقه تا ${prayerNameFa}`;
}

/**
 * Resolves any Iranian or global CityLocation by ID with fallback to Tehran.
 */
export function resolveCityOrDefault(cityId?: string | null): CityLocation {
  if (!cityId) return DEFAULT_CITY;
  return getCityById(cityId) ?? DEFAULT_CITY;
}
