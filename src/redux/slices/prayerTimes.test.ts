import { describe, expect, it } from 'vitest';

import { RootState } from '../RootState';

import reducer, {
  initialState,
  resetPrayerLocationToAuto,
  selectAsrSchool,
  selectCalculationMethod,
  selectCustomPrayerLocation,
  selectHijriOffsetDays,
  selectPrayerLocationMode,
  selectPrayerTimeFormat,
  selectPrayerTimesState,
  selectSelectedCityId,
  setAsrSchool,
  setCalculationMethod,
  setHijriOffsetDays,
  setPrayerCity,
  setPrayerCustomLocation,
  setTimeFormat,
} from './prayerTimes';

import { AsrJuristicSchool, CalculationMethodId } from '@/utils/prayer/types';

const asRootState = (prayerTimes?: ReturnType<typeof reducer>): RootState =>
  ({ prayerTimes } as unknown as RootState);

/* eslint-disable react-func/max-lines-per-function */
describe('prayerTimes slice', () => {
  it('returns the expected initial state', () => {
    const state = reducer(undefined, { type: '@@INIT' });
    expect(state).toEqual(initialState);
    expect(state.locationMode).toBe('auto');
    expect(state.calculationMethod).toBe('AUTO');
    expect(state.asrSchool).toBe(AsrJuristicSchool.STANDARD);
    expect(state.timeFormat).toBe('auto');
    expect(state.hijriOffsetDays).toBe(0);
  });

  it('sets a selected city and clears any custom GPS location', () => {
    const gpsState = reducer(
      initialState,
      setPrayerCustomLocation({
        latitude: 51.5074,
        longitude: -0.1278,
        label: 'London',
        timeZone: 'Europe/London',
        countryCode: 'GB',
      }),
    );
    const cityState = reducer(gpsState, setPrayerCity('mashhad'));
    expect(cityState.locationMode).toBe('city');
    expect(cityState.selectedCityId).toBe('mashhad');
    expect(cityState.customLocation).toBeNull();
  });

  it('sets a custom GPS location and resets to auto cleanly', () => {
    const custom = {
      latitude: 40.7128,
      longitude: -74.006,
      label: 'New York',
      timeZone: 'America/New_York',
      countryCode: 'US',
    };
    const gpsState = reducer(
      reducer(initialState, setPrayerCity('tehran')),
      setPrayerCustomLocation(custom),
    );
    expect(gpsState.locationMode).toBe('gps');
    expect(gpsState.selectedCityId).toBeNull();
    expect(gpsState.customLocation).toEqual(custom);

    const resetState = reducer(gpsState, resetPrayerLocationToAuto());
    expect(resetState.locationMode).toBe('auto');
    expect(resetState.selectedCityId).toBeNull();
    expect(resetState.customLocation).toBeNull();
  });

  it('updates calculation method, Asr school, and time format', () => {
    let state = reducer(initialState, setCalculationMethod(CalculationMethodId.ISNA));
    state = reducer(state, setAsrSchool(AsrJuristicSchool.HANAFI));
    state = reducer(state, setTimeFormat('24h'));

    expect(state.calculationMethod).toBe(CalculationMethodId.ISNA);
    expect(state.asrSchool).toBe(AsrJuristicSchool.HANAFI);
    expect(state.timeFormat).toBe('24h');
  });

  it('clamps hijriOffsetDays to [-2, 2] and handles non-finite inputs', () => {
    expect(reducer(initialState, setHijriOffsetDays(5)).hijriOffsetDays).toBe(2);
    expect(reducer(initialState, setHijriOffsetDays(-7)).hijriOffsetDays).toBe(-2);
    expect(reducer(initialState, setHijriOffsetDays(1.4)).hijriOffsetDays).toBe(1);
    expect(reducer(initialState, setHijriOffsetDays(Number.NaN)).hijriOffsetDays).toBe(0);
  });

  it('exposes defensive selectors with fallback to initialState', () => {
    const emptyRoot = asRootState(undefined);
    expect(selectPrayerTimesState(emptyRoot)).toEqual(initialState);
    expect(selectSelectedCityId(emptyRoot)).toBeNull();

    const populated = reducer(
      reducer(initialState, setPrayerCity('isfahan')),
      setHijriOffsetDays(-1),
    );
    const root = asRootState(populated);
    expect(selectPrayerLocationMode(root)).toBe('city');
    expect(selectSelectedCityId(root)).toBe('isfahan');
    expect(selectCustomPrayerLocation(root)).toBeNull();
    expect(selectCalculationMethod(root)).toBe('AUTO');
    expect(selectAsrSchool(root)).toBe(AsrJuristicSchool.STANDARD);
    expect(selectPrayerTimeFormat(root)).toBe('auto');
    expect(selectHijriOffsetDays(root)).toBe(-1);
  });
});
