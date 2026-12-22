import { expect, it } from 'vitest';

import {
  formatJalaliDate,
  formatTime24,
  getDateIsoInTimezone,
  getTimezoneOffsetHours,
  gregorianToHijri,
  gregorianToJalali,
} from './prayerEngine';

it('converts Gregorian dates to Solar Hijri (Jalali) and formats for fa and en', () => {
  expect(gregorianToJalali(2024, 3, 20)).toEqual({ jy: 1403, jm: 1, jd: 1 });
  expect(formatJalaliDate(new Date('2026-10-04T12:00:00Z'), 'fa', 'Asia/Tehran')).toBe(
    '۱۲ مهر ۱۴۰۵',
  );
  expect(formatJalaliDate(new Date('2026-10-04T12:00:00Z'), 'en', 'Asia/Tehran')).toBe(
    '12 Mehr 1405',
  );
});

it('converts Gregorian dates to Islamic Lunar Hijri via Kuwaiti algorithm', () => {
  expect(gregorianToHijri(new Date('2024-03-20T12:00:00Z'), 'UTC')).toMatchObject({
    hy: 1445,
    hm: 9,
  });
  expect(gregorianToHijri(new Date('2026-10-04T12:00:00Z'), 'Asia/Tehran')).toMatchObject({
    hy: 1448,
    hm: 4,
  });
});

it('resolves half-hour, DST, and invalid timezone offsets safely', () => {
  expect(getTimezoneOffsetHours(new Date('2024-03-20T12:00:00Z'), 'Asia/Tehran')).toBe(3.5);
  expect(getTimezoneOffsetHours(new Date('2024-03-20T12:00:00Z'), 'Asia/Kolkata')).toBe(5.5);
  expect(getTimezoneOffsetHours(new Date('2024-01-15T12:00:00Z'), 'America/New_York')).toBe(-5);
  expect(getTimezoneOffsetHours(new Date('2024-07-15T12:00:00Z'), 'America/New_York')).toBe(-4);
  expect(typeof getTimezoneOffsetHours(new Date('2024-03-20T12:00:00Z'), 'Invalid/Zone')).toBe(
    'number',
  );
});

it('extracts target calendar dates across timezone boundaries and formats 24h times', () => {
  expect(getDateIsoInTimezone(new Date('2024-06-21T22:10:00Z'), 'Asia/Tokyo')).toBe('2024-06-22');
  expect(getDateIsoInTimezone(new Date('2024-06-21T22:10:00Z'), 'America/Los_Angeles')).toBe(
    '2024-06-21',
  );
  expect(formatTime24(4.5)).toBe('04:30');
  expect(formatTime24(24.25)).toBe('00:15');
  expect(formatTime24(Number.NaN)).toBe('--:--');
});
