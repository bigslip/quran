import { HighLatitudeRule } from './types';

const HIGH_LATITUDE_THRESHOLD = 48;

const getHighLatitudePortion = (rule: HighLatitudeRule, angle: number): number => {
  if (rule === HighLatitudeRule.ONE_SEVENTH) {
    return 1.0 / 7.0;
  }
  if (rule === HighLatitudeRule.ANGLE_BASED) {
    return angle / 60.0;
  }
  return 0.5;
};

/**
 * Applies high-latitude twilight adjustment when the sun does not reach the target depression angle
 * or when twilight exceeds the configured fraction of the night above 48° latitude.
 *
 * @param {number | null} rawHour - Solved astronomical hour, or null when unreachable.
 * @param {number} anchor - Sunrise (morning) or sunset (evening) decimal hour.
 * @param {number} nightHours - Duration of night in hours.
 * @param {number} angle - Twilight depression angle in degrees.
 * @param {number} latitude - Observer latitude in decimal degrees.
 * @param {HighLatitudeRule} rule - High-latitude adjustment rule.
 * @param {boolean} isEvening - True for Maghrib/Isha, false for Fajr.
 * @returns {number} Adjusted decimal hour.
 */
const adjustHighLatitudeTwilight = (
  rawHour: number | null,
  anchor: number,
  nightHours: number,
  angle: number,
  latitude: number,
  rule: HighLatitudeRule,
  isEvening: boolean,
): number => {
  const maxTwilight = getHighLatitudePortion(rule, angle) * nightHours;
  const fallback = isEvening ? anchor + maxTwilight : anchor - maxTwilight;
  if (rawHour === null) {
    return fallback;
  }
  if (rule !== HighLatitudeRule.NONE && Math.abs(latitude) > HIGH_LATITUDE_THRESHOLD) {
    const twilight = isEvening ? rawHour - anchor : anchor - rawHour;
    if (twilight > maxTwilight || twilight < 0) {
      return fallback;
    }
  }
  return rawHour;
};

export default adjustHighLatitudeTwilight;
