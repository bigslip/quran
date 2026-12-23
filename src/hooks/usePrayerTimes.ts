import { useEffect, useMemo, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import useHasMounted from './useHasMounted';
import usePrayerLocationDetection, { PrayerLocationError } from './usePrayerLocationDetection';

import { PrayerTimeFormat, selectPrayerTimesState } from '@/redux/slices/prayerTimes';
import {
  getBrowserTimeZone,
  resolveEffectivePrayerLocation,
} from '@/utils/prayer/locationResolver';
import {
  computeDayScheduleBundle,
  evaluateDayScheduleBundle,
  getDateIsoInTimezone,
} from '@/utils/prayer/prayerEngine';
import {
  AsrJuristicSchool,
  CalculationMethodId,
  CityLocation,
  DayPrayerComputation,
} from '@/utils/prayer/types';
import { getFormattedHijriDate, getFormattedSecondaryDate } from '@/utils/spiritualTime';

export type { PrayerLocationError };

export interface UsePrayerTimesResult {
  isReady: boolean;
  resolvedCity: CityLocation | null;
  locationDisplayName: string;
  isAutoDetected: boolean;
  resolvedMethod: CalculationMethodId;
  asrSchool: AsrJuristicSchool;
  timeFormat: PrayerTimeFormat;
  schedule: DayPrayerComputation | null;
  hijriDate: string;
  secondaryDate: string;
  detectLocation: () => Promise<void>;
  isDetectingLocation: boolean;
  locationError: PrayerLocationError | null;
  clearLocationError: () => void;
}

const MINUTE_ROLLOVER_BUFFER_MS = 50;

const getDelayUntilNextMinuteMs = (current: Date): number =>
  Math.max(
    MINUTE_ROLLOVER_BUFFER_MS,
    (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + MINUTE_ROLLOVER_BUFFER_MS,
  );

const useMinuteAlignedClock = (isActive: boolean): Date => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!isActive) {
      return undefined;
    }
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let isCancelled = false;
    const scheduleNextTick = (): void => {
      timeoutId = setTimeout(() => {
        if (!isCancelled) {
          setNow(new Date());
          scheduleNextTick();
        }
      }, getDelayUntilNextMinuteMs(new Date()));
    };
    setNow(new Date());
    scheduleNextTick();
    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, [isActive]);

  return now;
};

/**
 * Provides reactive, timezone-aware astronomical prayer times, calendar dates, and GPS detection.
 *
 * @param {boolean} [enabled] Whether timers and schedule computations should run.
 * @returns {UsePrayerTimesResult} Prayer schedule state, metadata, and location detection controls.
 */
const usePrayerTimes = (enabled = true): UsePrayerTimesResult => {
  const { lang } = useTranslation();
  const hasMounted = useHasMounted();
  const isActive = enabled && hasMounted;
  const prayerState = useSelector(selectPrayerTimesState);
  const now = useMinuteAlignedClock(isActive);
  const geo = usePrayerLocationDetection(lang);
  const browserTimeZone = useMemo(() => (isActive ? getBrowserTimeZone() : undefined), [isActive]);
  const location = useMemo(
    () => resolveEffectivePrayerLocation(prayerState, browserTimeZone, lang),
    [prayerState, browserTimeZone, lang],
  );
  const resolvedMethod =
    prayerState.calculationMethod === 'AUTO'
      ? location.defaultMethod
      : prayerState.calculationMethod;
  const dateKey = isActive ? getDateIsoInTimezone(now, location.timeZone) : '';
  const dayBundle = useMemo(() => {
    if (!isActive || !dateKey) {
      return null;
    }
    return computeDayScheduleBundle(dateKey, {
      latitude: location.latitude,
      longitude: location.longitude,
      elevation: location.elevation,
      timeZone: location.timeZone,
      method: resolvedMethod,
      asrSchool: prayerState.asrSchool,
    });
  }, [
    isActive,
    dateKey,
    location.latitude,
    location.longitude,
    location.elevation,
    location.timeZone,
    resolvedMethod,
    prayerState.asrSchool,
  ]);
  const schedule = useMemo(
    () => (dayBundle ? evaluateDayScheduleBundle(dayBundle, now) : null),
    [dayBundle, now],
  );
  const noonDate = useMemo(
    () => (dayBundle ? new Date(dayBundle.today.timestamps.dhuhr) : null),
    [dayBundle],
  );
  const hijriDate = useMemo(
    () =>
      noonDate
        ? getFormattedHijriDate(noonDate, lang, {
            hijriOffsetDays: prayerState.hijriOffsetDays,
            timeZone: location.timeZone,
          })
        : '',
    [noonDate, lang, prayerState.hijriOffsetDays, location.timeZone],
  );
  const secondaryDate = useMemo(
    () => (noonDate ? getFormattedSecondaryDate(noonDate, lang, location.timeZone) : ''),
    [noonDate, lang, location.timeZone],
  );

  return {
    isReady: isActive,
    resolvedCity: location.resolvedCity,
    locationDisplayName: location.locationDisplayName,
    isAutoDetected: location.isAutoDetected,
    resolvedMethod,
    asrSchool: prayerState.asrSchool,
    timeFormat: prayerState.timeFormat,
    schedule,
    hijriDate,
    secondaryDate,
    ...geo,
  };
};

export default usePrayerTimes;
