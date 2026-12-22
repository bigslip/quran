import { expect, it } from 'vitest';

import { calculatePrayerTimesForDate, computeDayPrayerSchedule } from './prayerEngine';
import { AsrJuristicSchool, CalculationMethodId, HighLatitudeRule } from './types';

const TEHRAN = {
  latitude: 35.7,
  longitude: 51.42,
  elevation: 1200,
  timeZone: 'Asia/Tehran',
  method: CalculationMethodId.TEHRAN,
};

const toMins = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

it.each([
  [2024, 3, 20, '04:44', '06:08', '12:12', '18:16', '18:34', '23:29'],
  [2024, 6, 21, '03:02', '04:49', '12:06', '19:24', '19:45', '23:13'],
  [2024, 9, 22, '04:29', '05:52', '11:57', '18:01', '18:19', '23:15'],
  [2024, 12, 21, '05:40', '07:10', '12:03', '16:55', '17:15', '23:18'],
  [2026, 10, 4, '04:38', '06:01', '11:53', '17:44', '18:02', '23:12'],
])('matches official Tehran ephemeris %i-%i-%i', (y, m, d, fajr, sr, dhuhr, ss, maghrib, mid) => {
  const times = calculatePrayerTimesForDate(y, m, d, TEHRAN, 3.5);
  expect(times).toMatchObject({ fajr, sunrise: sr, dhuhr, sunset: ss, maghrib, midnight: mid });
  if (y === 2026) {
    expect(times.imsak).toBe('04:28');
  }
});

it('computes Makkah Umm al-Qura with 90-minute Isha interval', () => {
  const times = calculatePrayerTimesForDate(2024, 3, 20, {
    latitude: 21.4225,
    longitude: 39.8262,
    timeZone: 'Asia/Riyadh',
    method: CalculationMethodId.UMM_AL_QURA,
  });
  expect(times.maghrib).toBe(times.sunset);
  expect(toMins(times.isha) - toMins(times.maghrib)).toBe(90);
});

it('computes London MWL in both winter and high-latitude summer', () => {
  const opts = {
    latitude: 51.5074,
    longitude: -0.1278,
    timeZone: 'Europe/London',
    method: CalculationMethodId.MWL,
  };
  const winter = calculatePrayerTimesForDate(2024, 12, 21, opts);
  const summer = calculatePrayerTimesForDate(2024, 6, 21, opts);
  expect(toMins(winter.fajr)).toBeLessThan(toMins(winter.sunrise));
  expect(toMins(winter.sunset)).toBeLessThan(toMins(winter.isha));
  expect(summer.fajr).toMatch(/^\d{2}:\d{2}$/);
  expect(toMins(summer.fajr)).toBeLessThan(toMins(summer.sunrise));
  expect(toMins(summer.sunset)).toBeLessThan(toMins(summer.isha));
});

it('handles New York ISNA across US DST spring-forward transition', () => {
  const opts = {
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: 'America/New_York',
    method: CalculationMethodId.ISNA,
  };
  const before = computeDayPrayerSchedule(new Date('2024-03-09T17:00:00Z'), opts);
  const after = computeDayPrayerSchedule(new Date('2024-03-10T17:00:00Z'), opts);
  expect(before.tzOffsetHours).toBe(-5);
  expect(after.tzOffsetHours).toBe(-4);
  const dBefore = before.milestones.find((m) => m.key === 'dhuhr')!;
  const dAfter = after.milestones.find((m) => m.key === 'dhuhr')!;
  expect(toMins(dAfter.time24) - toMins(dBefore.time24)).toBeGreaterThanOrEqual(58);
});

it.each([
  HighLatitudeRule.ANGLE_BASED,
  HighLatitudeRule.MIDDLE_OF_NIGHT,
  HighLatitudeRule.ONE_SEVENTH,
])('produces strictly ordered Stockholm summer schedule (%s)', (highLatitudeRule) => {
  const schedule = computeDayPrayerSchedule(new Date('2024-06-21T12:00:00Z'), {
    latitude: 59.3293,
    longitude: 18.0686,
    timeZone: 'Europe/Stockholm',
    method: CalculationMethodId.MWL,
    highLatitudeRule,
  });
  schedule.milestones.forEach((m) => expect(m.time24).toMatch(/^\d{2}:\d{2}$/));
  const ts = Object.fromEntries(schedule.milestones.map((m) => [m.key, m.timestampMs]));
  expect(ts.imsak).toBeLessThan(ts.fajr);
  expect(ts.fajr).toBeLessThan(ts.sunrise);
  expect(ts.sunrise).toBeLessThan(ts.dhuhr);
  expect(ts.dhuhr).toBeLessThan(ts.asr);
  expect(ts.asr).toBeLessThan(ts.maghrib);
  expect(ts.maghrib).toBeLessThan(ts.isha);
});

it('computes Hanafi Asr later than Standard Asr and applies optional elevation dip', () => {
  const std = calculatePrayerTimesForDate(2024, 6, 21, TEHRAN, 3.5);
  const hanafi = calculatePrayerTimesForDate(
    2024,
    6,
    21,
    { ...TEHRAN, asrSchool: AsrJuristicSchool.HANAFI },
    3.5,
  );
  const dip = calculatePrayerTimesForDate(2024, 6, 21, { ...TEHRAN, useElevationDip: true }, 3.5);
  expect(toMins(hanafi.asr) - toMins(std.asr)).toBeGreaterThanOrEqual(45);
  expect(toMins(dip.sunrise)).toBeLessThan(toMins(std.sunrise));
  expect(toMins(dip.sunset)).toBeGreaterThan(toMins(std.sunset));
});

it('tracks current, next, passed, and upcoming statuses across daytime windows', () => {
  const fajr = computeDayPrayerSchedule(new Date('2026-10-04T01:30:00Z'), TEHRAN);
  expect([fajr.currentPrayerKey, fajr.nextPrayerKey, fajr.nextMilestoneKey]).toEqual([
    'fajr',
    'dhuhr',
    'sunrise',
  ]);
  const duha = computeDayPrayerSchedule(new Date('2026-10-04T05:30:00Z'), TEHRAN);
  expect([duha.currentPrayerKey, duha.nextPrayerKey]).toEqual([null, 'dhuhr']);
  expect(duha.milestones.find((m) => m.key === 'fajr')?.status).toBe('passed');
  expect(duha.milestones.find((m) => m.key === 'dhuhr')?.status).toBe('next');
  const asr = computeDayPrayerSchedule(new Date('2026-10-04T12:30:00Z'), TEHRAN);
  expect([asr.currentPrayerKey, asr.nextPrayerKey]).toEqual(['asr', 'maghrib']);
  expect(asr.milestones.find((m) => m.key === 'asr')?.status).toBe('current');
});

it('handles post-Isha rollover to tomorrow Fajr and 00:10 post-midnight rollover', () => {
  const postIsha = computeDayPrayerSchedule(new Date('2026-10-04T18:30:00Z'), TEHRAN);
  const tomorrow = computeDayPrayerSchedule(new Date('2026-10-05T08:00:00Z'), TEHRAN);
  expect(postIsha.nextPrayerTimestampMs).toBe(
    tomorrow.milestones.find((m) => m.key === 'fajr')!.timestampMs,
  );
  const stockholm = {
    latitude: 59.3293,
    longitude: 18.0686,
    timeZone: 'Europe/Stockholm',
    method: CalculationMethodId.MWL,
  };
  const early = computeDayPrayerSchedule(new Date('2024-06-21T22:10:00Z'), stockholm);
  expect([
    early.dateIso,
    early.currentPrayerKey,
    early.nextPrayerKey,
    early.nextMilestoneKey,
  ]).toEqual(['2024-06-22', 'isha', 'fajr', 'midnight']);
  expect(early.milestones.find((m) => m.key === 'isha')?.status).toBe('upcoming');
  expect(early.milestones.find((m) => m.key === 'fajr')?.status).toBe('next');
});
