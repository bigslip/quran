export const CalculationMethodId = {
  TEHRAN: 'TEHRAN',
  JAFARI: 'JAFARI',
  MWL: 'MWL',
  ISNA: 'ISNA',
  UMM_AL_QURA: 'UMM_AL_QURA',
  EGYPT: 'EGYPT',
  KARACHI: 'KARACHI',
  TURKEY: 'TURKEY',
} as const;

export type CalculationMethodId = (typeof CalculationMethodId)[keyof typeof CalculationMethodId];

export const AsrJuristicSchool = {
  STANDARD: 'STANDARD',
  HANAFI: 'HANAFI',
} as const;

export type AsrJuristicSchool = (typeof AsrJuristicSchool)[keyof typeof AsrJuristicSchool];

export const HighLatitudeRule = {
  NONE: 'NONE',
  MIDDLE_OF_NIGHT: 'MIDDLE_OF_NIGHT',
  ONE_SEVENTH: 'ONE_SEVENTH',
  ANGLE_BASED: 'ANGLE_BASED',
} as const;

export type HighLatitudeRule = (typeof HighLatitudeRule)[keyof typeof HighLatitudeRule];

export const MidnightMode = {
  JAFARI: 'JAFARI',
  STANDARD: 'STANDARD',
} as const;

export type MidnightMode = (typeof MidnightMode)[keyof typeof MidnightMode];

export type PrayerMilestoneKey =
  | 'imsak'
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'sunset'
  | 'maghrib'
  | 'isha'
  | 'midnight';

export type ObligatoryPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerMilestoneStatus = 'passed' | 'current' | 'next' | 'upcoming';

export interface CityLocation {
  id: string;
  nameEn: string;
  nameFa: string;
  nameAr?: string;
  nameNative?: string;
  countryCode: string;
  countryNameEn: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timeZone: string;
  defaultMethod: CalculationMethodId;
  isIranianCapital?: boolean;
}

export interface PrayerCalculationOptions {
  latitude: number;
  longitude: number;
  elevation?: number;
  timeZone: string;
  method?: CalculationMethodId;
  asrSchool?: AsrJuristicSchool;
  highLatitudeRule?: HighLatitudeRule;
  useElevationDip?: boolean;
}

export interface ComputedPrayerMilestone {
  key: PrayerMilestoneKey;
  time24: string;
  timestampMs: number;
  decimalHour: number;
  status: PrayerMilestoneStatus;
}

export interface DayPrayerComputation {
  dateIso: string;
  timeZone: string;
  tzOffsetHours: number;
  method: CalculationMethodId;
  asrSchool: AsrJuristicSchool;
  milestones: ComputedPrayerMilestone[];
  currentPrayerKey: ObligatoryPrayerKey | null;
  nextPrayerKey: ObligatoryPrayerKey;
  nextMilestoneKey: PrayerMilestoneKey;
  nextPrayerTimestampMs: number;
  nextPrayerRemainingMs: number;
  currentWindowProgress: number;
}

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

export interface HijriDate {
  hy: number;
  hm: number;
  hd: number;
}
