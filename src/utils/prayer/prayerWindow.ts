import { fixHour } from './solarPosition';
import { formatTime24, getValidDate } from './timezoneUtils';
import {
  AsrJuristicSchool,
  CalculationMethodId,
  DayPrayerComputation,
  ObligatoryPrayerKey,
  PrayerMilestoneKey,
  PrayerMilestoneStatus,
} from './types';

export const MILESTONE_ORDER: PrayerMilestoneKey[] = [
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

export const OBLIGATORY_PRAYER_KEYS: ObligatoryPrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export interface BuiltDay {
  dateIso: string;
  tzOffsetHours: number;
  hours: Record<PrayerMilestoneKey, number>;
  timestamps: Record<PrayerMilestoneKey, number>;
}

export interface WindowState {
  currentPrayerKey: ObligatoryPrayerKey | null;
  nextPrayerKey: ObligatoryPrayerKey;
  nextPrayerTimestampMs: number;
  windowStartMs: number;
  nextMilestoneKey: PrayerMilestoneKey;
}

const resolveNextMilestoneKey = (
  nowMs: number,
  today: BuiltDay,
  yesterday: BuiltDay,
): PrayerMilestoneKey => {
  if (
    nowMs < yesterday.timestamps.midnight &&
    yesterday.timestamps.midnight < today.timestamps.imsak
  ) {
    return 'midnight';
  }
  const upcoming = MILESTONE_ORDER.find((key) => today.timestamps[key] > nowMs);
  return upcoming ?? 'imsak';
};

/**
 * Resolves the active prayer window, next prayer, and next milestone across midnight rollovers.
 *
 * @param {number} nowMs - Current UTC epoch milliseconds.
 * @param {BuiltDay} today - Today's computed schedule.
 * @param {BuiltDay} yesterday - Yesterday's computed schedule.
 * @param {BuiltDay} tomorrow - Tomorrow's computed schedule.
 * @returns {WindowState} Active window and next prayer pointers.
 */
export const resolveWindowState = (
  nowMs: number,
  today: BuiltDay,
  yesterday: BuiltDay,
  tomorrow: BuiltDay,
): WindowState => {
  const t = today.timestamps;
  const nextMilestoneKey = resolveNextMilestoneKey(nowMs, today, yesterday);
  const windows: [number, ObligatoryPrayerKey | null, ObligatoryPrayerKey, number, number][] = [
    [t.fajr, 'isha', 'fajr', t.fajr, yesterday.timestamps.isha],
    [t.sunrise, 'fajr', 'dhuhr', t.dhuhr, t.fajr],
    [t.dhuhr, null, 'dhuhr', t.dhuhr, t.fajr],
    [t.asr, 'dhuhr', 'asr', t.asr, t.dhuhr],
    [t.maghrib, 'asr', 'maghrib', t.maghrib, t.asr],
    [t.isha, 'maghrib', 'isha', t.isha, t.maghrib],
  ];
  const matched = windows.find(([endMs]) => nowMs < endMs);
  if (matched) {
    return {
      currentPrayerKey: matched[1],
      nextPrayerKey: matched[2],
      nextPrayerTimestampMs: matched[3],
      windowStartMs: matched[4],
      nextMilestoneKey,
    };
  }
  return {
    currentPrayerKey: 'isha',
    nextPrayerKey: 'fajr',
    nextPrayerTimestampMs: tomorrow.timestamps.fajr,
    windowStartMs: t.isha,
    nextMilestoneKey,
  };
};

/**
 * Computes the lifecycle status of a single milestone relative to the current time.
 *
 * @param {PrayerMilestoneKey} key - Milestone key.
 * @param {number} timestampMs - Milestone UTC timestamp.
 * @param {number} nowMs - Current UTC timestamp.
 * @param {WindowState} windowState - Resolved active window state.
 * @returns {PrayerMilestoneStatus} Milestone status.
 */
export const getMilestoneStatus = (
  key: PrayerMilestoneKey,
  timestampMs: number,
  nowMs: number,
  windowState: WindowState,
): PrayerMilestoneStatus => {
  if (key === windowState.currentPrayerKey && timestampMs <= nowMs) {
    return 'current';
  }
  if (key === windowState.nextPrayerKey && timestampMs > nowMs) {
    return 'next';
  }
  if (timestampMs <= nowMs) {
    return 'passed';
  }
  return 'upcoming';
};

export interface AstronomicalDayBundle {
  dateIso: string;
  timeZone: string;
  method: CalculationMethodId;
  asrSchool: AsrJuristicSchool;
  today: BuiltDay;
  yesterday: BuiltDay;
  tomorrow: BuiltDay;
}

/**
 * Evaluates active/next prayer statuses and countdowns against a precomputed day bundle.
 *
 * @param {AstronomicalDayBundle} bundle - Precomputed astronomical day bundle.
 * @param {Date} now - Current instant.
 * @returns {DayPrayerComputation} Full schedule and active/next prayer state.
 */
export const evaluateDayScheduleBundle = (
  bundle: AstronomicalDayBundle,
  now: Date,
): DayPrayerComputation => {
  const nowMs = getValidDate(now).getTime();
  const { today, yesterday, tomorrow } = bundle;
  const ws = resolveWindowState(nowMs, today, yesterday, tomorrow);
  const totalMs = Math.max(1, ws.nextPrayerTimestampMs - ws.windowStartMs);
  const milestones = MILESTONE_ORDER.map((key) => ({
    key,
    time24: formatTime24(today.hours[key]),
    timestampMs: today.timestamps[key],
    decimalHour: fixHour(today.hours[key]),
    status: getMilestoneStatus(key, today.timestamps[key], nowMs, ws),
  }));
  return {
    dateIso: today.dateIso,
    timeZone: bundle.timeZone,
    tzOffsetHours: today.tzOffsetHours,
    method: bundle.method,
    asrSchool: bundle.asrSchool,
    milestones,
    currentPrayerKey: ws.currentPrayerKey,
    nextPrayerKey: ws.nextPrayerKey,
    nextMilestoneKey: ws.nextMilestoneKey,
    nextPrayerTimestampMs: ws.nextPrayerTimestampMs,
    nextPrayerRemainingMs: Math.max(0, ws.nextPrayerTimestampMs - nowMs),
    currentWindowProgress: Math.min(1, Math.max(0, (nowMs - ws.windowStartMs) / totalMs)),
  };
};
