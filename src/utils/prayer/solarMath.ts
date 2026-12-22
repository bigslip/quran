import { CalculationMethodParams } from './calculationMethods';
import adjustHighLatitudeTwilight from './highLatitude';
import {
  computeAsrHour,
  computeDhuhrHour,
  degToRad,
  fixHour,
  getSolarPosition,
  julianDay,
  radToDeg,
  SolarBase,
} from './solarPosition';
import { AsrJuristicSchool, HighLatitudeRule } from './types';

export interface RawDayPrayerHours {
  imsak: number;
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  sunset: number;
  maghrib: number;
  isha: number;
}

export interface RawDayParams {
  year: number;
  month: number;
  day: number;
  latitude: number;
  longitude: number;
  elevation: number;
  tzOffsetHours: number;
  methodParams: CalculationMethodParams;
  asrSchool: AsrJuristicSchool;
  highLatitudeRule: HighLatitudeRule;
  useElevationDip: boolean;
}

const STANDARD_HORIZON_DIP = -0.8333;
const ELEVATION_DIP_FACTOR = 0.0347;

const solveAngleHour = (
  base: SolarBase,
  targetAngle: number,
  approxHourLocal: number,
  isEvening: boolean,
  shouldClamp: boolean,
): number | null => {
  const latRad = degToRad(base.latitude);
  const altRad = degToRad(targetAngle);
  let hour = approxHourLocal;
  for (let iter = 0; iter < 2; iter += 1) {
    const sun = getSolarPosition(base.jd0 + (hour - base.tzOffsetHours) / 24.0);
    const deltaRad = degToRad(sun.declination);
    const cosH =
      (Math.sin(altRad) - Math.sin(latRad) * Math.sin(deltaRad)) /
      (Math.cos(latRad) * Math.cos(deltaRad));
    if (!shouldClamp && (cosH < -1.0 || cosH > 1.0)) {
      return null;
    }
    const h = radToDeg(Math.acos(Math.max(-1.0, Math.min(1.0, cosH)))) / 15.0;
    const dhuhr = fixHour(12.0 - base.longitude / 15.0 - sun.equationOfTime + base.tzOffsetHours);
    hour = isEvening ? dhuhr + h : dhuhr - h;
  }
  return hour;
};

const solveTwilight = (
  params: RawDayParams,
  base: SolarBase,
  angle: number,
  approxHourLocal: number,
  anchor: number,
  nightHours: number,
  isEvening: boolean,
): number => {
  const shouldClamp = params.highLatitudeRule === HighLatitudeRule.NONE;
  const raw = solveAngleHour(base, -angle, approxHourLocal, isEvening, shouldClamp);
  return adjustHighLatitudeTwilight(
    raw,
    anchor,
    nightHours,
    angle,
    params.latitude,
    params.highLatitudeRule,
    isEvening,
  );
};

const computeEveningPrayers = (
  params: RawDayParams,
  base: SolarBase,
  dhuhr: number,
  sunset: number,
  night: number,
): { maghrib: number; isha: number } => {
  const { methodParams } = params;
  const maghrib =
    methodParams.maghribAngle > 0
      ? solveTwilight(params, base, methodParams.maghribAngle, dhuhr + 6.5, sunset, night, true)
      : sunset + (methodParams.maghribOffsetMinutes ?? 0) / 60.0;
  const isha =
    typeof methodParams.ishaIntervalMinutes === 'number'
      ? maghrib + methodParams.ishaIntervalMinutes / 60.0
      : solveTwilight(
          params,
          base,
          methodParams.ishaAngle ?? 15.0,
          dhuhr + 7.5,
          sunset,
          night,
          true,
        );
  return { maghrib, isha };
};

/**
 * Computes raw unwrapped decimal-hour prayer times for a single calendar date.
 *
 * @param {RawDayParams} params - Date, location, timezone offset, and calculation rules.
 * @returns {RawDayPrayerHours} Decimal-hour times for all daily milestones prior to midnight.
 */
export const computeRawDayPrayerHours = (params: RawDayParams): RawDayPrayerHours => {
  const { year, month, day, latitude, longitude, elevation, tzOffsetHours, methodParams } = params;
  const jd0 = julianDay(year, month, day, 0);
  const dhuhr = computeDhuhrHour(jd0, longitude, tzOffsetHours);
  const dip =
    params.useElevationDip && elevation > 0
      ? STANDARD_HORIZON_DIP - ELEVATION_DIP_FACTOR * Math.sqrt(elevation)
      : STANDARD_HORIZON_DIP;
  const base: SolarBase = { jd0, latitude, longitude, tzOffsetHours };
  const sunrise = solveAngleHour(base, dip, dhuhr - 6.0, false, true) as number;
  const sunset = solveAngleHour(base, dip, dhuhr + 6.0, true, true) as number;
  const night = fixHour(sunrise - sunset);
  const fajr = solveTwilight(
    params,
    base,
    methodParams.fajrAngle,
    dhuhr - 7.5,
    sunrise,
    night,
    false,
  );
  const { maghrib, isha } = computeEveningPrayers(params, base, dhuhr, sunset, night);
  const shadowFactor = params.asrSchool === AsrJuristicSchool.HANAFI ? 2.0 : 1.0;
  const asr = computeAsrHour(base, dhuhr + 3.0, shadowFactor);
  const imsak = fajr - methodParams.imsakOffsetMinutes / 60.0;
  return { imsak, fajr, sunrise, dhuhr, asr, sunset, maghrib, isha };
};
