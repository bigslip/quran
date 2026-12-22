import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { RootState } from '../RootState';

import SliceName from '@/redux/types/SliceName';
import { AsrJuristicSchool, CalculationMethodId } from '@/utils/prayer/types';

export type PrayerLocationMode = 'auto' | 'city' | 'gps';
export type PrayerTimeFormat = 'auto' | '12h' | '24h';
export type PrayerCalculationMethodPreference = CalculationMethodId | 'AUTO';

export interface CustomPrayerLocation {
  latitude: number;
  longitude: number;
  label: string;
  timeZone: string;
  countryCode?: string;
}

export interface PrayerTimesState {
  locationMode: PrayerLocationMode;
  selectedCityId: string | null;
  customLocation: CustomPrayerLocation | null;
  calculationMethod: PrayerCalculationMethodPreference;
  asrSchool: AsrJuristicSchool;
  timeFormat: PrayerTimeFormat;
  hijriOffsetDays: number;
}

export const MIN_HIJRI_OFFSET_DAYS = -2;
export const MAX_HIJRI_OFFSET_DAYS = 2;

export const initialState: PrayerTimesState = {
  locationMode: 'auto',
  selectedCityId: null,
  customLocation: null,
  calculationMethod: 'AUTO',
  asrSchool: AsrJuristicSchool.STANDARD,
  timeFormat: 'auto',
  hijriOffsetDays: 0,
};

const clampHijriOffsetDays = (offset: number): number => {
  if (!Number.isFinite(offset)) {
    return 0;
  }
  return Math.max(MIN_HIJRI_OFFSET_DAYS, Math.min(MAX_HIJRI_OFFSET_DAYS, Math.round(offset)));
};

export const prayerTimesSlice = createSlice({
  name: SliceName.PRAYER_TIMES,
  initialState,
  reducers: {
    setPrayerCity: (state, action: PayloadAction<string>): PrayerTimesState => ({
      ...state,
      locationMode: 'city',
      selectedCityId: action.payload,
      customLocation: null,
    }),
    setPrayerCustomLocation: (
      state,
      action: PayloadAction<CustomPrayerLocation>,
    ): PrayerTimesState => ({
      ...state,
      locationMode: 'gps',
      selectedCityId: null,
      customLocation: action.payload,
    }),
    resetPrayerLocationToAuto: (state): PrayerTimesState => ({
      ...state,
      locationMode: 'auto',
      selectedCityId: null,
      customLocation: null,
    }),
    setCalculationMethod: (
      state,
      action: PayloadAction<PrayerCalculationMethodPreference>,
    ): PrayerTimesState => ({
      ...state,
      calculationMethod: action.payload,
    }),
    setAsrSchool: (state, action: PayloadAction<AsrJuristicSchool>): PrayerTimesState => ({
      ...state,
      asrSchool: action.payload,
    }),
    setTimeFormat: (state, action: PayloadAction<PrayerTimeFormat>): PrayerTimesState => ({
      ...state,
      timeFormat: action.payload,
    }),
    setHijriOffsetDays: (state, action: PayloadAction<number>): PrayerTimesState => ({
      ...state,
      hijriOffsetDays: clampHijriOffsetDays(action.payload),
    }),
  },
});

export const selectPrayerTimesState = (state: RootState): PrayerTimesState =>
  state.prayerTimes ?? initialState;

export const selectPrayerLocationMode = (state: RootState): PrayerLocationMode =>
  selectPrayerTimesState(state).locationMode;

export const selectSelectedCityId = (state: RootState): string | null =>
  selectPrayerTimesState(state).selectedCityId;

export const selectCustomPrayerLocation = (state: RootState): CustomPrayerLocation | null =>
  selectPrayerTimesState(state).customLocation;

export const selectCalculationMethod = (state: RootState): PrayerCalculationMethodPreference =>
  selectPrayerTimesState(state).calculationMethod;

export const selectAsrSchool = (state: RootState): AsrJuristicSchool =>
  selectPrayerTimesState(state).asrSchool;

export const selectPrayerTimeFormat = (state: RootState): PrayerTimeFormat =>
  selectPrayerTimesState(state).timeFormat;

export const selectHijriOffsetDays = (state: RootState): number =>
  selectPrayerTimesState(state).hijriOffsetDays;

export const {
  setPrayerCity,
  setPrayerCustomLocation,
  resetPrayerLocationToAuto,
  setCalculationMethod,
  setAsrSchool,
  setTimeFormat,
  setHijriOffsetDays,
} = prayerTimesSlice.actions;

export default prayerTimesSlice.reducer;
