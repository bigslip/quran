export interface SolarPosition {
  declination: number;
  equationOfTime: number;
}

export const degToRad = (degrees: number): number => (degrees * Math.PI) / 180.0;

export const radToDeg = (radians: number): number => (radians * 180.0) / Math.PI;

export const fixAngle = (angle: number): number => {
  const mod = angle % 360.0;
  return mod < 0 ? mod + 360.0 : mod;
};

export const fixHour = (hour: number): number => {
  const mod = hour % 24.0;
  return mod < 0 ? mod + 24.0 : mod;
};

/**
 * Calculates Julian Day for a given Gregorian date and fractional hour.
 *
 * @param {number} year - Full Gregorian year.
 * @param {number} month - Month (1-12).
 * @param {number} day - Day of month (1-31).
 * @param {number} [hourFraction] - Fractional hour of the day.
 * @returns {number} Julian Day number.
 */
export const julianDay = (
  year: number,
  month: number,
  day: number,
  hourFraction: number = 0,
): number => {
  const y = month <= 2 ? year - 1 : year;
  const m = month <= 2 ? month + 12 : month;
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    (day + hourFraction / 24.0) +
    b -
    1524.5
  );
};

/**
 * Computes solar declination (degrees) and equation of time (hours) via Jean Meeus formulas.
 *
 * @param {number} jd - Julian Day number.
 * @returns {SolarPosition} Declination in degrees and equation of time in hours.
 */
export const getSolarPosition = (jd: number): SolarPosition => {
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = fixAngle(280.46646 + t * (36000.76983 + t * 0.0003032));
  const m = fixAngle(357.52911 + t * (35999.05029 - 0.0001537 * t));
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    Math.sin(degToRad(m)) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(degToRad(2 * m)) * (0.019993 - 0.000101 * t) +
    Math.sin(degToRad(3 * m)) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const lambda = l0 + c - 0.00569 - 0.00478 * Math.sin(degToRad(omega));
  const eps0 = 23.0 + (26.0 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60.0) / 60.0;
  const eps = eps0 + 0.00256 * Math.cos(degToRad(omega));
  const declination = radToDeg(Math.asin(Math.sin(degToRad(eps)) * Math.sin(degToRad(lambda))));
  const y = Math.tan(degToRad(eps) / 2.0) ** 2;
  const eqtMinutes =
    4.0 *
    radToDeg(
      y * Math.sin(2.0 * degToRad(l0)) -
        2.0 * e * Math.sin(degToRad(m)) +
        4.0 * e * y * Math.sin(degToRad(m)) * Math.cos(2.0 * degToRad(l0)) -
        0.5 * y * y * Math.sin(4.0 * degToRad(l0)) -
        1.25 * e * e * Math.sin(2.0 * degToRad(m)),
    );
  return { declination, equationOfTime: eqtMinutes / 60.0 };
};

/**
 * Computes solar transit (Dhuhr) local decimal hour using 2-pass iterative refinement.
 *
 * @param {number} jd0 - Julian Day at 00:00 UTC of the target calendar date.
 * @param {number} longitude - Observer longitude in degrees (east positive).
 * @param {number} tzOffsetHours - Timezone offset from UTC in hours.
 * @returns {number} Local decimal hour of solar transit.
 */
export const computeDhuhrHour = (jd0: number, longitude: number, tzOffsetHours: number): number => {
  const sun0 = getSolarPosition(jd0 + (12.0 - longitude / 15.0) / 24.0);
  const sunTransit = getSolarPosition(jd0 + (12.0 - longitude / 15.0 - sun0.equationOfTime) / 24.0);
  return fixHour(12.0 - longitude / 15.0 - sunTransit.equationOfTime + tzOffsetHours);
};

export interface SolarBase {
  jd0: number;
  latitude: number;
  longitude: number;
  tzOffsetHours: number;
}

/**
 * Computes Asr prayer local decimal hour using 2-pass iterative refinement.
 *
 * @param {SolarBase} base - Julian day, coordinates, and timezone offset.
 * @param {number} approxHourLocal - Initial estimate in local decimal hours.
 * @param {number} shadowFactor - Juristic shadow ratio (1.0 Standard/Jafari, 2.0 Hanafi).
 * @returns {number} Local decimal hour of Asr.
 */
export const computeAsrHour = (
  base: SolarBase,
  approxHourLocal: number,
  shadowFactor: number,
): number => {
  const latRad = degToRad(base.latitude);
  let hour = approxHourLocal;
  for (let iter = 0; iter < 2; iter += 1) {
    const sun = getSolarPosition(base.jd0 + (hour - base.tzOffsetHours) / 24.0);
    const deltaRad = degToRad(sun.declination);
    const asrAltRad = Math.atan(1.0 / (shadowFactor + Math.tan(Math.abs(latRad - deltaRad))));
    const cosH =
      (Math.sin(asrAltRad) - Math.sin(latRad) * Math.sin(deltaRad)) /
      (Math.cos(latRad) * Math.cos(deltaRad));
    const h = radToDeg(Math.acos(Math.max(-1.0, Math.min(1.0, cosH)))) / 15.0;
    const dhuhr = fixHour(12.0 - base.longitude / 15.0 - sun.equationOfTime + base.tzOffsetHours);
    hour = dhuhr + h;
  }
  return hour;
};
