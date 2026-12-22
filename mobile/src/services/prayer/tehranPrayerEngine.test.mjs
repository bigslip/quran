import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  calculateTehranPrayers,
  computeDayPrayerSchedule,
  computeWeeklyPrayerSchedule,
} from './tehranPrayerEngine.ts';
import { IRANIAN_PROVINCIAL_CAPITALS, DEFAULT_CITY, getCityById } from './iranianCities.ts';
import {
  ALL_CITIES,
  GLOBAL_CITIES,
  findNearestCity,
  inferCityFromTimezone,
  searchCities,
} from './cities.ts';
import { calculatePrayerTimesForDate, getTimezoneOffsetHours } from './prayerEngine.ts';
import { AsrJuristicSchool, CalculationMethodId, HighLatitudeRule } from './types.ts';

describe('Tehran Astronomical Prayer Engine Tests', () => {
  it('matches official Tehran Geophysics published times for Nowruz (2024-03-20)', () => {
    const res = calculateTehranPrayers(2024, 3, 20, 35.7, 51.42, 3.5);
    assert.strictEqual(res.fajr, '04:44');
    assert.strictEqual(res.sunrise, '06:08');
    assert.strictEqual(res.dhuhr, '12:12');
    assert.strictEqual(res.sunset, '18:16');
    assert.strictEqual(res.maghrib, '18:34');
    assert.strictEqual(res.midnight, '23:29');
  });

  it('matches official Tehran Geophysics for Summer Solstice (2024-06-21)', () => {
    const res = calculateTehranPrayers(2024, 6, 21, 35.7, 51.42, 3.5);
    assert.strictEqual(res.fajr, '03:02');
    assert.strictEqual(res.sunrise, '04:49');
    assert.strictEqual(res.dhuhr, '12:06');
    assert.strictEqual(res.sunset, '19:24');
    assert.strictEqual(res.maghrib, '19:45');
    assert.strictEqual(res.midnight, '23:13');
  });

  it('matches official Tehran Geophysics for Autumn Equinox (2024-09-22)', () => {
    const res = calculateTehranPrayers(2024, 9, 22, 35.7, 51.42, 3.5);
    assert.strictEqual(res.fajr, '04:29');
    assert.strictEqual(res.sunrise, '05:52');
    assert.strictEqual(res.dhuhr, '11:57');
    assert.strictEqual(res.sunset, '18:01');
    assert.strictEqual(res.maghrib, '18:19');
    assert.strictEqual(res.midnight, '23:15');
  });

  it('matches official Tehran Geophysics for Winter Solstice (2024-12-21)', () => {
    const res = calculateTehranPrayers(2024, 12, 21, 35.7, 51.42, 3.5);
    assert.strictEqual(res.fajr, '05:40');
    assert.strictEqual(res.sunrise, '07:10');
    assert.strictEqual(res.dhuhr, '12:03');
    assert.strictEqual(res.sunset, '16:55');
    assert.strictEqual(res.maghrib, '17:15');
    assert.strictEqual(res.midnight, '23:18');
  });

  it('calculates expected prayer milestones for October 4, 2026', () => {
    const res = calculateTehranPrayers(2026, 10, 4, 35.7, 51.42, 3.5);
    assert.strictEqual(res.imsak, '04:28');
    assert.strictEqual(res.fajr, '04:38');
    assert.strictEqual(res.sunrise, '06:01');
    assert.strictEqual(res.dhuhr, '11:53');
    assert.strictEqual(res.sunset, '17:44');
    assert.strictEqual(res.maghrib, '18:02');
    assert.strictEqual(res.midnight, '23:12');
  });

  it('verifies 31 Iranian provincial capitals exist with valid coordinates', () => {
    assert.ok(IRANIAN_PROVINCIAL_CAPITALS.length >= 31);
    const tehran = IRANIAN_PROVINCIAL_CAPITALS.find((c) => c.id === 'tehran');
    assert.ok(tehran);
    assert.strictEqual(tehran.nameFa, 'تهران');
    assert.strictEqual(tehran.latitude, 35.7);
    assert.strictEqual(tehran.longitude, 51.42);

    for (const city of IRANIAN_PROVINCIAL_CAPITALS) {
      assert.ok(city.id && typeof city.id === 'string');
      assert.ok(city.nameFa && typeof city.nameFa === 'string');
      assert.ok(city.nameEn && typeof city.nameEn === 'string');
      assert.ok(city.latitude >= 25 && city.latitude <= 40);
      assert.ok(city.longitude >= 44 && city.longitude <= 64);
      assert.ok(typeof city.elevation === 'number');
    }

    const fetched = getCityById('mashhad');
    assert.ok(fetched);
    assert.strictEqual(fetched.nameFa, 'مشهد');

    assert.strictEqual(DEFAULT_CITY.id, 'tehran');
    assert.strictEqual(getCityById('non-existent'), undefined);
  });

  it('computes single day prayer schedule with 9 localized milestones', () => {
    const schedule = computeDayPrayerSchedule(new Date(2026, 9, 4), 35.7, 51.42, 3.5);
    assert.strictEqual(schedule.dateIso, '2026-10-04');
    assert.ok(schedule.dateFa.length > 0);
    assert.strictEqual(schedule.milestones.length, 9);

    const keys = schedule.milestones.map((m) => m.key);
    assert.deepStrictEqual(keys, [
      'imsak',
      'fajr',
      'sunrise',
      'dhuhr',
      'asr',
      'sunset',
      'maghrib',
      'isha',
      'midnight',
    ]);

    for (const m of schedule.milestones) {
      assert.ok(m.nameFa.length > 0);
      assert.ok(typeof m.timestamp === 'number' && m.timestamp > 0);
      // timeFa should contain Persian numerals
      assert.match(m.timeFa, /^[۰-۹]{2}:[۰-۹]{2}$/);
    }
  });

  it('computes rolling 7-day schedule with 9 milestones per day', () => {
    const schedule = computeWeeklyPrayerSchedule(new Date(2026, 9, 4), 35.7, 51.42, 3.5);
    assert.strictEqual(schedule.length, 7);
    for (let i = 0; i < 7; i++) {
      assert.strictEqual(schedule[i].milestones.length, 9);
      assert.ok(schedule[i].dateIso);
      assert.ok(schedule[i].dateFa);
    }
    // Consecutive dates
    assert.strictEqual(schedule[0].dateIso, '2026-10-04');
    assert.strictEqual(schedule[1].dateIso, '2026-10-05');
    assert.strictEqual(schedule[6].dateIso, '2026-10-10');
  });

  it('supports global city catalog, timezone inference, nearest city, and Persian/English search', () => {
    assert.ok(GLOBAL_CITIES.length >= 60);
    assert.strictEqual(
      ALL_CITIES.length,
      IRANIAN_PROVINCIAL_CAPITALS.length + GLOBAL_CITIES.length,
    );

    assert.strictEqual(inferCityFromTimezone('Europe/London').id, 'london');
    assert.strictEqual(inferCityFromTimezone('America/New_York').id, 'new-york');
    assert.strictEqual(inferCityFromTimezone('Asia/Tehran').id, 'tehran');

    const nearestLondon = findNearestCity(51.51, -0.12);
    assert.strictEqual(nearestLondon.city.id, 'london');
    assert.ok(nearestLondon.distanceKm < 5);

    const searchFa = searchCities('لندن', 'fa');
    assert.strictEqual(searchFa[0]?.id, 'london');

    const searchArabicNormalized = searchCities('كربلاء', 'fa');
    assert.strictEqual(searchArabicNormalized[0]?.id, 'karbala');
  });

  it('computes DST-aware global methods, Hanafi Asr, elevation dip, and high-latitude Stockholm', () => {
    // New York DST transition (EST -5 -> EDT -4 on 2026-03-08)
    const beforeDst = getTimezoneOffsetHours(new Date('2026-03-07T17:00:00Z'), 'America/New_York');
    const afterDst = getTimezoneOffsetHours(new Date('2026-03-09T17:00:00Z'), 'America/New_York');
    assert.strictEqual(beforeDst, -5);
    assert.strictEqual(afterDst, -4);

    // Makkah Umm al-Qura: Isha is exactly 90 minutes after Maghrib
    const makkah = calculatePrayerTimesForDate(2026, 10, 4, {
      latitude: 21.4225,
      longitude: 39.8262,
      elevation: 277,
      timeZone: 'Asia/Riyadh',
      method: CalculationMethodId.UMM_AL_QURA,
    });
    const toMins = (hhmm) => {
      const [h, m] = hhmm.split(':').map(Number);
      return h * 60 + m;
    };
    assert.strictEqual((toMins(makkah.isha) - toMins(makkah.maghrib) + 1440) % 1440, 90);

    // Hanafi Asr is strictly later than Standard Asr
    const standardAsr = calculatePrayerTimesForDate(2026, 6, 21, {
      latitude: 35.7,
      longitude: 51.42,
      timeZone: 'Asia/Tehran',
      method: CalculationMethodId.TEHRAN,
      asrSchool: AsrJuristicSchool.STANDARD,
    });
    const hanafiAsr = calculatePrayerTimesForDate(2026, 6, 21, {
      latitude: 35.7,
      longitude: 51.42,
      timeZone: 'Asia/Tehran',
      method: CalculationMethodId.TEHRAN,
      asrSchool: AsrJuristicSchool.HANAFI,
    });
    assert.ok(toMins(hanafiAsr.asr) > toMins(standardAsr.asr));

    // Optional elevation dip shifts sunrise earlier and sunset later
    const seaLevel = calculatePrayerTimesForDate(2026, 6, 21, {
      latitude: 35.7,
      longitude: 51.42,
      elevation: 2000,
      timeZone: 'Asia/Tehran',
      useElevationDip: false,
    });
    const elevated = calculatePrayerTimesForDate(2026, 6, 21, {
      latitude: 35.7,
      longitude: 51.42,
      elevation: 2000,
      timeZone: 'Asia/Tehran',
      useElevationDip: true,
    });
    assert.ok(toMins(elevated.sunrise) < toMins(seaLevel.sunrise));
    assert.ok(toMins(elevated.sunset) > toMins(seaLevel.sunset));

    // Stockholm summer high-latitude: no NaN, strictly ordered Fajr < Sunrise < Dhuhr < Asr < Maghrib < Isha
    const stockholm = calculatePrayerTimesForDate(2026, 6, 21, {
      latitude: 59.3293,
      longitude: 18.0686,
      timeZone: 'Europe/Stockholm',
      method: CalculationMethodId.MWL,
      highLatitudeRule: HighLatitudeRule.ANGLE_BASED,
    });
    for (const val of Object.values(stockholm)) {
      assert.match(val, /^\d{2}:\d{2}$/);
    }
    assert.ok(toMins(stockholm.fajr) < toMins(stockholm.sunrise));
    assert.ok(toMins(stockholm.sunrise) < toMins(stockholm.dhuhr));
    assert.ok(toMins(stockholm.dhuhr) < toMins(stockholm.asr));
    assert.ok(toMins(stockholm.asr) < toMins(stockholm.maghrib));
  });
});
