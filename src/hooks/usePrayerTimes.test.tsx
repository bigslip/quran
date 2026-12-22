/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import usePrayerTimes, { UsePrayerTimesResult } from './usePrayerTimes';

import prayerTimesReducer, {
  PrayerTimesState,
  setCalculationMethod,
  setPrayerCity,
} from '@/redux/slices/prayerTimes';
import * as prayerEngine from '@/utils/prayer/prayerEngine';
import { CalculationMethodId } from '@/utils/prayer/types';

let mockLang = 'en';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: mockLang }),
}));

const createStore = (preloaded?: Partial<PrayerTimesState>) =>
  configureStore({
    reducer: { prayerTimes: prayerTimesReducer },
    ...(preloaded && {
      preloadedState: {
        prayerTimes: { ...prayerTimesReducer(undefined, { type: '@@INIT' }), ...preloaded },
      },
    }),
  });

let latestResult: UsePrayerTimesResult | null = null;

const Probe: React.FC = () => {
  const result = usePrayerTimes();
  latestResult = result;
  return (
    <div
      data-testid="probe"
      data-ready={String(result.isReady)}
      data-location={result.locationDisplayName}
      data-method={result.resolvedMethod}
      data-next={result.schedule?.nextPrayerKey ?? ''}
      data-error={result.locationError ?? ''}
    />
  );
};

const renderProbe = (store = createStore()) =>
  render(
    <Provider store={store}>
      <Probe />
    </Provider>,
  );

describe('usePrayerTimes', () => {
  beforeEach(() => {
    mockLang = 'en';
    latestResult = null;
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-20T06:00:30.000Z'));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('stays SSR-safe before hydration and becomes ready after mount', () => {
    const store = createStore();
    const ssrHtml = renderToStaticMarkup(
      <Provider store={store}>
        <Probe />
      </Provider>,
    );
    expect(ssrHtml).toContain('data-ready="false"');
    expect(ssrHtml).toContain('data-next=""');

    renderProbe(store);
    expect(screen.getByTestId('probe').getAttribute('data-ready')).toBe('true');
    expect(latestResult?.schedule).not.toBeNull();
    expect(latestResult?.hijriDate).not.toBe('');
    expect(latestResult?.secondaryDate).not.toBe('');
  });

  it('resolves selected city with localized name and calculation method override', () => {
    mockLang = 'fa';
    const store = createStore();
    renderProbe(store);

    act(() => {
      store.dispatch(setPrayerCity('mashhad'));
      store.dispatch(setCalculationMethod(CalculationMethodId.JAFARI));
    });

    expect(screen.getByTestId('probe').getAttribute('data-location')).toBe('مشهد');
    expect(screen.getByTestId('probe').getAttribute('data-method')).toBe(
      CalculationMethodId.JAFARI,
    );
    expect(latestResult?.isAutoDetected).toBe(false);
    expect(latestResult?.resolvedCity?.id).toBe('mashhad');
  });

  it('memoizes astronomical day bundle across minute-aligned timer ticks', () => {
    const bundleSpy = vi.spyOn(prayerEngine, 'computeDayScheduleBundle');
    const store = createStore({ locationMode: 'city', selectedCityId: 'tehran' });
    renderProbe(store);

    expect(bundleSpy).toHaveBeenCalledTimes(1);
    const initialRemaining = latestResult?.schedule?.nextPrayerRemainingMs ?? 0;

    act(() => {
      vi.advanceTimersByTime(30_100);
    });

    expect(bundleSpy).toHaveBeenCalledTimes(1);
    expect(latestResult?.schedule?.nextPrayerRemainingMs).toBeLessThan(initialRemaining);
  });

  it('snaps nearby GPS coordinates to nearest city and handles geolocation errors', async () => {
    const store = createStore();
    const mockGetCurrentPosition = vi.fn(
      (onSuccess: PositionCallback, onError?: PositionErrorCallback) => {
        if (onError) {
          onSuccess({ coords: { latitude: 35.7, longitude: 51.4 } } as GeolocationPosition);
        }
      },
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: mockGetCurrentPosition },
    });

    renderProbe(store);
    await act(async () => latestResult?.detectLocation());
    expect(store.getState().prayerTimes.locationMode).toBe('gps');
    expect(store.getState().prayerTimes.customLocation?.label).toBe('Tehran');

    mockGetCurrentPosition.mockImplementationOnce((...args) => {
      args[1]?.({ code: 1 } as GeolocationPositionError);
    });
    await act(async () => latestResult?.detectLocation());
    expect(screen.getByTestId('probe').getAttribute('data-error')).toBe('denied');
    act(() => latestResult?.clearLocationError());
    expect(screen.getByTestId('probe').getAttribute('data-error')).toBe('');

    mockGetCurrentPosition.mockImplementationOnce((onSuccess: PositionCallback) => {
      onSuccess({ coords: { latitude: 10.5, longitude: -30.25 } } as GeolocationPosition);
    });
    await act(async () => latestResult?.detectLocation());
    expect(store.getState().prayerTimes.customLocation?.label).toBe('10.50°N, 30.25°W');
  });

  it('sets unsupported error when navigator.geolocation is absent', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    renderProbe();
    await act(async () => latestResult?.detectLocation());
    expect(screen.getByTestId('probe').getAttribute('data-error')).toBe('unsupported');
  });
});
