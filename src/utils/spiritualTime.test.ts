/* eslint-disable react-func/max-lines-per-function */
import { describe, expect, it, vi } from 'vitest';

import {
  formatLocalizedCountdownParts,
  formatLocalizedPrayerTime,
  getDailySpiritualData,
  getFormattedHijriDate,
  getFormattedSecondaryDate,
  getTimeOfDayPeriod,
  isFriday,
  isNightTime,
} from './spiritualTime';

import { getCityById } from '@/utils/prayer/cities';

describe('spiritualTime', () => {
  describe('isFriday', () => {
    it('returns true on Friday and false on other days', () => {
      expect(isFriday(new Date(2026, 8, 4, 10, 0, 0))).toBe(true);
      expect(isFriday(new Date(2026, 8, 3, 10, 0, 0))).toBe(false);
      expect(isFriday(new Date(2026, 8, 5, 10, 0, 0))).toBe(false);
      expect(isFriday(new Date(2026, 8, 6, 10, 0, 0))).toBe(false);
    });
  });

  describe('isNightTime', () => {
    it('returns true for 20:00-04:59 and false for 05:00-19:59', () => {
      expect(isNightTime(new Date(2026, 8, 3, 20, 0, 0))).toBe(true);
      expect(isNightTime(new Date(2026, 8, 3, 23, 59, 0))).toBe(true);
      expect(isNightTime(new Date(2026, 8, 3, 0, 0, 0))).toBe(true);
      expect(isNightTime(new Date(2026, 8, 3, 4, 59, 0))).toBe(true);
      expect(isNightTime(new Date(2026, 8, 3, 5, 0, 0))).toBe(false);
      expect(isNightTime(new Date(2026, 8, 3, 12, 0, 0))).toBe(false);
      expect(isNightTime(new Date(2026, 8, 3, 19, 59, 0))).toBe(false);
    });
  });

  describe('getTimeOfDayPeriod', () => {
    it('returns morning, afternoon, evening, and night buckets accurately', () => {
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 5, 0, 0))).toBe('morning');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 11, 59, 59))).toBe('morning');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 12, 0, 0))).toBe('afternoon');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 16, 59, 59))).toBe('afternoon');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 17, 0, 0))).toBe('evening');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 19, 59, 59))).toBe('evening');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 20, 0, 0))).toBe('night');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 0, 0, 0))).toBe('night');
      expect(getTimeOfDayPeriod(new Date(2026, 8, 3, 4, 59, 59))).toBe('night');
    });
  });

  describe('defensive Date handling', () => {
    it('handles invalid dates gracefully without throwing', () => {
      const invalidDate = new Date('invalid');
      expect(() => isFriday(invalidDate)).not.toThrow();
      expect(() => isNightTime(invalidDate)).not.toThrow();
      expect(() => getTimeOfDayPeriod(invalidDate)).not.toThrow();
    });
  });

  describe('getDailySpiritualData', () => {
    it('computes distinct astronomical times for different cities and dates', () => {
      const tehran = getCityById('tehran');
      const london = getCityById('london');
      const winter = new Date('2024-12-21T08:00:00Z');
      const summer = new Date('2024-06-21T08:00:00Z');

      const tehranWinter = getDailySpiritualData(winter, 'en', {
        latitude: tehran.latitude,
        longitude: tehran.longitude,
        timeZone: tehran.timeZone,
        method: tehran.defaultMethod,
        timeFormat: '24h',
      });
      const tehranSummer = getDailySpiritualData(summer, 'en', {
        latitude: tehran.latitude,
        longitude: tehran.longitude,
        timeZone: tehran.timeZone,
        method: tehran.defaultMethod,
        timeFormat: '24h',
      });
      const londonWinter = getDailySpiritualData(winter, 'en', {
        latitude: london.latitude,
        longitude: london.longitude,
        timeZone: london.timeZone,
        method: london.defaultMethod,
        timeFormat: '24h',
      });

      expect(tehranWinter.prayerMilestones).toHaveLength(5);
      expect(tehranWinter.prayerMilestones[0].time).toBe('05:40');
      expect(tehranSummer.prayerMilestones[0].time).toBe('03:02');
      expect(londonWinter.prayerMilestones[0].time).not.toBe(tehranWinter.prayerMilestones[0].time);
    });
  });

  describe('calendar and time formatters', () => {
    it('computes algorithmic Hijri fallback instead of hardcoded 1448 AH when Intl throws', () => {
      const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
        throw new Error('unsupported');
      });
      try {
        const formatted = getFormattedHijriDate(new Date('2024-03-20T12:00:00Z'), 'en', {
          timeZone: 'UTC',
        });
        expect(formatted).toContain('1445');
        expect(formatted).not.toBe('1448 AH');
      } finally {
        spy.mockRestore();
      }
    });

    it('applies hijriOffsetDays and formats Solar Hijri for fa and Gregorian for en', () => {
      const baseDate = new Date('2024-03-20T12:00:00Z');
      const day0 = getFormattedHijriDate(baseDate, 'en', { hijriOffsetDays: 0, timeZone: 'UTC' });
      const dayPlus1 = getFormattedHijriDate(baseDate, 'en', {
        hijriOffsetDays: 1,
        timeZone: 'UTC',
      });
      expect(day0).not.toBe(dayPlus1);

      const faSecondary = getFormattedSecondaryDate(baseDate, 'fa', 'Asia/Tehran');
      expect(faSecondary).toContain('۱۴۰۳');
      const enSecondary = getFormattedSecondaryDate(baseDate, 'en', 'UTC');
      expect(enSecondary).toContain('Mar');
    });

    it('formats prayer times across locales and formats', () => {
      expect(formatLocalizedPrayerTime('05:12', 'en', '24h')).toBe('05:12');
      expect(formatLocalizedPrayerTime('17:05', 'en', '12h')).toBe('5:05 PM');
      expect(formatLocalizedPrayerTime('00:15', 'en', '24h')).toBe('00:15');
      expect(formatLocalizedPrayerTime('05:12', 'fa', '24h')).toBe('۰۵:۱۲');
      expect(formatLocalizedPrayerTime('invalid', 'en', '24h')).toBe('--:--');
    });

    it('splits countdown milliseconds into structured hours, minutes, and sub-minute flag', () => {
      expect(formatLocalizedCountdownParts(0)).toEqual({
        hours: 0,
        minutes: 0,
        isLessThanMinute: true,
      });
      expect(formatLocalizedCountdownParts(45_000)).toEqual({
        hours: 0,
        minutes: 0,
        isLessThanMinute: true,
      });
      expect(formatLocalizedCountdownParts(125 * 60_000)).toEqual({
        hours: 2,
        minutes: 5,
        isLessThanMinute: false,
      });
    });
  });
});
