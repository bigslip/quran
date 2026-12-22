import { Translate } from 'next-translate';

import type { PrayerTimeFormat } from '@/redux/slices/prayerTimes';
import { toLocalizedNumber } from '@/utils/locale';
import { CalculationMethodParams } from '@/utils/prayer/calculationMethods';
import {
  formatLocalizedCountdownParts,
  formatLocalizedPrayerTime,
} from '@/utils/prayer/dateFormatting';
import {
  CalculationMethodId,
  DayPrayerComputation,
  ObligatoryPrayerKey,
  PrayerMilestoneStatus,
} from '@/utils/prayer/types';

export interface PrayerMetadataItem {
  id: ObligatoryPrayerKey;
  arabicName: string;
  defaultName: string;
  defaultSub: string;
  defaultDesc: string;
}

export interface PrayerArchData extends PrayerMetadataItem {
  time: string;
  status: PrayerMilestoneStatus;
  sunriseTime?: string;
}

export interface SecondaryMilestoneItem {
  key: 'imsak' | 'sunrise' | 'sunset' | 'midnight';
  translationKey: string;
  time: string;
}

const createMeta = (
  id: ObligatoryPrayerKey,
  arabicName: string,
  defaultName: string,
  defaultSub: string,
  defaultDesc: string,
): PrayerMetadataItem => ({ id, arabicName, defaultName, defaultSub, defaultDesc });

export const PRAYER_METADATA: PrayerMetadataItem[] = [
  createMeta('fajr', 'الفجر', 'Fajr', 'Dawn', 'Dawn prayer before morning sunrise'),
  createMeta('dhuhr', 'الظهر', 'Dhuhr', 'Midday', 'Noon prayer as sun passes zenith'),
  createMeta('asr', 'العصر', 'Asr', 'Afternoon', 'Late afternoon prayer of remembrance'),
  createMeta('maghrib', 'المغرب', 'Maghrib', 'Sunset', 'Sunset prayer immediately after dusk'),
  createMeta('isha', 'العشاء', 'Isha', 'Night', 'Night prayer before resting in peace'),
];

export const METHOD_TRANSLATION_KEY: Record<CalculationMethodId, string> = {
  [CalculationMethodId.TEHRAN]: 'prayer-method-tehran',
  [CalculationMethodId.JAFARI]: 'prayer-method-jafari',
  [CalculationMethodId.MWL]: 'prayer-method-mwl',
  [CalculationMethodId.ISNA]: 'prayer-method-isna',
  [CalculationMethodId.UMM_AL_QURA]: 'prayer-method-umm-al-qura',
  [CalculationMethodId.EGYPT]: 'prayer-method-egypt',
  [CalculationMethodId.KARACHI]: 'prayer-method-karachi',
  [CalculationMethodId.TURKEY]: 'prayer-method-turkey',
};

const SECONDARY_KEYS: Array<{ key: SecondaryMilestoneItem['key']; translationKey: string }> = [
  { key: 'imsak', translationKey: 'prayer-imsak' },
  { key: 'sunrise', translationKey: 'prayer-sunrise' },
  { key: 'sunset', translationKey: 'prayer-sunset' },
  { key: 'midnight', translationKey: 'prayer-midnight' },
];

const toPlainNumber = (value: number, lang: string): string =>
  toLocalizedNumber(value, lang, false, { useGrouping: false });

/**
 * Formats a remaining countdown duration into a localized string using next-translate keys.
 *
 * @param {number} remainingMs - Remaining time in milliseconds.
 * @param {string} lang - Active UI locale code.
 * @param {Translate} t - Translation function scoped to `home`.
 * @returns {string} Localized countdown text.
 */
export const formatCountdownText = (remainingMs: number, lang: string, t: Translate): string => {
  const { hours, minutes, isLessThanMinute } = formatLocalizedCountdownParts(remainingMs);
  if (isLessThanMinute) {
    return t('prayer-countdown-less-than-min');
  }
  const localizedHours = toPlainNumber(hours, lang);
  const localizedMinutes = toPlainNumber(minutes, lang);
  if (hours > 0 && minutes > 0) {
    return t('prayer-countdown-hm', { hours: localizedHours, minutes: localizedMinutes });
  }
  return hours > 0
    ? t('prayer-countdown-h', { hours: localizedHours })
    : t('prayer-countdown-m', { minutes: localizedMinutes });
};

/**
 * Formats the calculation method's Fajr/Maghrib/Isha angle parameters for display.
 *
 * @param {CalculationMethodParams} method - Method parameters.
 * @param {string} lang - Active UI locale code.
 * @param {Translate} t - Translation function scoped to `home`.
 * @returns {string} Localized angle summary string.
 */
export const formatMethodAngleSummary = (
  method: CalculationMethodParams,
  lang: string,
  t: Translate,
): string => {
  const fajr = toPlainNumber(method.fajrAngle, lang);
  if (method.ishaIntervalMinutes) {
    return t('prayer-method-angles-interval', {
      fajr,
      minutes: toPlainNumber(method.ishaIntervalMinutes, lang),
    });
  }
  const isha = toPlainNumber(method.ishaAngle ?? 0, lang);
  return method.maghribAngle > 0
    ? t('prayer-method-angles-maghrib', {
        fajr,
        maghrib: toPlainNumber(method.maghribAngle, lang),
        isha,
      })
    : t('prayer-method-angles', { fajr, isha });
};

/**
 * Maps a computed prayer schedule into the 5 obligatory arch card view models.
 *
 * @param {DayPrayerComputation} schedule - Computed astronomical schedule.
 * @param {string} lang - Active UI locale code.
 * @param {PrayerTimeFormat} timeFormat - Time format preference.
 * @returns {PrayerArchData[]} Ordered array of 5 obligatory prayer arch cards.
 */
export const buildPrayerArchItems = (
  schedule: DayPrayerComputation,
  lang: string,
  timeFormat: PrayerTimeFormat,
): PrayerArchData[] => {
  const byKey = new Map(schedule.milestones.map((m) => [m.key, m]));
  const sunrise = byKey.get('sunrise');
  const sunriseTime = sunrise
    ? formatLocalizedPrayerTime(sunrise.time24, lang, timeFormat)
    : undefined;
  return PRAYER_METADATA.map((meta) => {
    const milestone = byKey.get(meta.id);
    return {
      ...meta,
      time: milestone ? formatLocalizedPrayerTime(milestone.time24, lang, timeFormat) : '--:--',
      status: milestone?.status ?? 'upcoming',
      ...(meta.id === 'fajr' && sunriseTime ? { sunriseTime } : {}),
    };
  });
};

/**
 * Extracts secondary astronomical milestones (Imsak, Sunrise, Sunset, Midnight) formatted for display.
 *
 * @param {DayPrayerComputation} schedule - Computed astronomical schedule.
 * @param {string} lang - Active UI locale code.
 * @param {PrayerTimeFormat} timeFormat - Time format preference.
 * @returns {SecondaryMilestoneItem[]} Secondary milestones in chronological order.
 */
export const buildSecondaryMilestones = (
  schedule: DayPrayerComputation,
  lang: string,
  timeFormat: PrayerTimeFormat,
): SecondaryMilestoneItem[] => {
  const byKey = new Map(schedule.milestones.map((m) => [m.key, m]));
  return SECONDARY_KEYS.map(({ key, translationKey }) => {
    const milestone = byKey.get(key);
    return {
      key,
      translationKey,
      time: milestone ? formatLocalizedPrayerTime(milestone.time24, lang, timeFormat) : '--:--',
    };
  });
};
