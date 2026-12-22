import { CalculationMethodId, MidnightMode } from './types';

export interface CalculationMethodParams {
  id: CalculationMethodId;
  fajrAngle: number;
  maghribAngle: number;
  maghribOffsetMinutes?: number;
  ishaAngle?: number;
  ishaIntervalMinutes?: number;
  imsakOffsetMinutes: number;
  midnightMode: MidnightMode;
  labelKey: string;
}

export const CALCULATION_METHODS: Record<CalculationMethodId, CalculationMethodParams> = {
  [CalculationMethodId.TEHRAN]: {
    id: CalculationMethodId.TEHRAN,
    fajrAngle: 17.7,
    maghribAngle: 4.5,
    ishaAngle: 14.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.JAFARI,
    labelKey: 'prayer.method.tehran',
  },
  [CalculationMethodId.JAFARI]: {
    id: CalculationMethodId.JAFARI,
    fajrAngle: 16.0,
    maghribAngle: 4.0,
    ishaAngle: 14.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.JAFARI,
    labelKey: 'prayer.method.jafari',
  },
  [CalculationMethodId.MWL]: {
    id: CalculationMethodId.MWL,
    fajrAngle: 18.0,
    maghribAngle: 0,
    ishaAngle: 17.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.mwl',
  },
  [CalculationMethodId.ISNA]: {
    id: CalculationMethodId.ISNA,
    fajrAngle: 15.0,
    maghribAngle: 0,
    ishaAngle: 15.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.isna',
  },
  [CalculationMethodId.UMM_AL_QURA]: {
    id: CalculationMethodId.UMM_AL_QURA,
    fajrAngle: 18.5,
    maghribAngle: 0,
    ishaIntervalMinutes: 90,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.umm-al-qura',
  },
  [CalculationMethodId.EGYPT]: {
    id: CalculationMethodId.EGYPT,
    fajrAngle: 19.5,
    maghribAngle: 0,
    ishaAngle: 17.5,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.egypt',
  },
  [CalculationMethodId.KARACHI]: {
    id: CalculationMethodId.KARACHI,
    fajrAngle: 18.0,
    maghribAngle: 0,
    ishaAngle: 18.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.karachi',
  },
  [CalculationMethodId.TURKEY]: {
    id: CalculationMethodId.TURKEY,
    fajrAngle: 18.0,
    maghribAngle: 0,
    ishaAngle: 17.0,
    imsakOffsetMinutes: 10,
    midnightMode: MidnightMode.STANDARD,
    labelKey: 'prayer.method.turkey',
  },
};

const COUNTRY_DEFAULT_METHODS: Record<string, CalculationMethodId> = {
  IR: CalculationMethodId.TEHRAN,
  IQ: CalculationMethodId.JAFARI,
  LB: CalculationMethodId.JAFARI,
  BH: CalculationMethodId.JAFARI,
  US: CalculationMethodId.ISNA,
  CA: CalculationMethodId.ISNA,
  SA: CalculationMethodId.UMM_AL_QURA,
  EG: CalculationMethodId.EGYPT,
  PK: CalculationMethodId.KARACHI,
  IN: CalculationMethodId.KARACHI,
  BD: CalculationMethodId.KARACHI,
  AF: CalculationMethodId.KARACHI,
  TR: CalculationMethodId.TURKEY,
};

/**
 * Returns the recommended calculation method for an ISO 3166-1 alpha-2 country code.
 *
 * @param {string} [countryCode] - Two-letter ISO country code.
 * @returns {CalculationMethodId} Recommended calculation method ID.
 */
export const getDefaultMethodForCountry = (countryCode?: string): CalculationMethodId => {
  if (!countryCode) {
    return CalculationMethodId.MWL;
  }
  const normalized = countryCode.trim().toUpperCase();
  return COUNTRY_DEFAULT_METHODS[normalized] ?? CalculationMethodId.MWL;
};
