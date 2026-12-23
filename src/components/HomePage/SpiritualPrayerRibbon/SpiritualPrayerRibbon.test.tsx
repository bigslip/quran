/* eslint-disable i18next/no-literal-string */
/* eslint-disable react-func/max-lines-per-function */
/* eslint-disable max-lines */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import enCommon from '../../../../locales/en/common.json';
import enHome from '../../../../locales/en/home.json';

import PrayerArchCard, { PrayerArchData } from './PrayerArchCard';
import SpiritualPrayerRibbon from './SpiritualPrayerRibbon';

import prayerTimesReducer, { PrayerTimesState } from '@/redux/slices/prayerTimes';
import { CalculationMethodId } from '@/utils/prayer/types';

const interpolate = (template: string, params?: Record<string, unknown>): string => {
  if (!params) {
    return template;
  }
  return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) =>
    String(params[token] ?? match),
  );
};

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en' }),
}));

vi.mock('@/icons/close.svg', () => ({
  default: () => <span aria-hidden="true">×</span>,
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, params?: Record<string, unknown> | null, options?: { default?: string }) => {
      const normalized = key.startsWith('common:') ? key.replace('common:', '') : key;
      const dictionary = key.startsWith('common:') ? enCommon : enHome;
      const raw = (dictionary as Record<string, unknown>)[normalized];
      if (typeof raw === 'string') {
        return interpolate(raw, params ?? undefined);
      }
      if (typeof options?.default === 'string') {
        return options.default;
      }
      return typeof params?.defaultValue === 'string' ? params.defaultValue : key;
    },
    lang: 'en',
  }),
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

const renderRibbon = (store = createStore()) =>
  render(
    <Provider store={store}>
      <SpiritualPrayerRibbon />
    </Provider>,
  );

describe('PrayerArchCard', () => {
  afterEach(() => {
    cleanup();
  });

  const basePrayer: PrayerArchData = {
    id: 'asr',
    arabicName: 'العصر',
    defaultName: 'Asr',
    defaultSub: 'Afternoon',
    defaultDesc: 'Late afternoon prayer of remembrance',
    time: '03:45 PM',
    status: 'next',
  };

  it('renders passed, current, and next prayer states accurately', () => {
    const { rerender } = render(<PrayerArchCard prayer={{ ...basePrayer, status: 'passed' }} />);
    expect(screen.getByTestId('prayer-arch-card').getAttribute('data-status')).toBe('passed');
    expect(screen.queryByTestId('next-prayer-badge')).toBeNull();
    expect(screen.queryByTestId('current-prayer-badge')).toBeNull();

    rerender(<PrayerArchCard prayer={{ ...basePrayer, status: 'current' }} />);
    expect(screen.getByTestId('prayer-arch-card').getAttribute('data-status')).toBe('current');
    expect(screen.getByTestId('current-prayer-badge').textContent).toBe('Now');

    rerender(<PrayerArchCard prayer={{ ...basePrayer, status: 'next' }} />);
    expect(screen.getByTestId('prayer-arch-card').getAttribute('data-status')).toBe('next');
    expect(screen.getByTestId('next-prayer-badge').textContent).toContain('Next');
  });

  it('renders sunrise meta on Fajr card when provided', () => {
    render(
      <PrayerArchCard
        prayer={{
          ...basePrayer,
          id: 'fajr',
          defaultName: 'Fajr',
          sunriseTime: '06:08 AM',
        }}
      />,
    );
    expect(screen.getByTestId('fajr-sunrise-meta').textContent).toBe('Sunrise 06:08 AM');
  });

  it('updates virtue toggle accessible name, aria-expanded, and displays Quran 2:238 for Asr', () => {
    render(<PrayerArchCard prayer={basePrayer} />);

    const openBtn = screen.getByRole('button', { name: 'Virtue' });
    expect(openBtn.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(openBtn);
    const closeBtn = screen.getByRole('button', { name: 'Close' });
    expect(closeBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Quran 2:238')).toBeTruthy();

    fireEvent.click(closeBtn);
    expect(screen.getByRole('button', { name: 'Virtue' }).getAttribute('aria-expanded')).toBe(
      'false',
    );
  });
});

describe('SpiritualPrayerRibbon (Prayer Horizon Strip)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-03-20T09:00:00.000Z'));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders height-matched compact loading skeleton during SSR before mount', () => {
    const store = createStore();
    const html = renderToStaticMarkup(
      <Provider store={store}>
        <SpiritualPrayerRibbon />
      </Provider>,
    );
    expect(html).toContain('data-testid="prayer-ribbon-skeleton"');
    expect(html).not.toBe('');
  });

  it('renders compact horizon strip by default with location, 5 prayers, countdown, and expandable panel', () => {
    const store = createStore({ locationMode: 'city', selectedCityId: 'tehran' });
    renderRibbon(store);

    expect(screen.getByTestId('prayer-horizon-bar')).toBeTruthy();
    expect(screen.getByTestId('prayer-location-name').textContent).toBe('Tehran');
    expect(screen.getByTestId('prayer-method-name').textContent).toBe('University of Tehran');
    expect(screen.getAllByTestId('prayer-horizon-item').length).toBe(5);
    expect(screen.getByTestId('prayer-countdown-timer').textContent).toContain('in');

    const locationBtn = screen.getByTestId('prayer-location-trigger');
    expect(locationBtn.textContent).toContain('Tehran');
    expect(locationBtn.textContent).toContain('University of Tehran');
    expect(locationBtn.getAttribute('aria-label')).toBeNull();

    // Collapsed by default: expanded panel and 5 arch cards are hidden, aria-controls omitted
    expect(screen.queryByTestId('prayer-all-times-panel')).toBeNull();
    expect(screen.queryAllByTestId('prayer-arch-card').length).toBe(0);

    const toggleBtn = screen.getByTestId('prayer-all-times-toggle');
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(toggleBtn.getAttribute('aria-controls')).toBeNull();
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    // Expanded sanctuary panel reveals dates, secondary milestones, sunrise, and 5 prayer arch cards
    const expandedPanel = screen.getByTestId('prayer-all-times-panel');
    expect(expandedPanel).toBeTruthy();
    expect(toggleBtn.getAttribute('aria-controls')).toBe(expandedPanel.getAttribute('id'));
    expect(screen.getByTestId('prayer-hijri-date').textContent).toBeTruthy();
    expect(screen.getByTestId('prayer-secondary-date').textContent).toBeTruthy();
    expect(screen.getByTestId('prayer-sunrise-pill').textContent).toContain('Sunrise');
    expect(screen.getByTestId('milestone-imsak')).toBeTruthy();
    expect(screen.getByTestId('milestone-sunrise')).toBeTruthy();
    expect(screen.getByTestId('milestone-sunset')).toBeTruthy();
    expect(screen.getByTestId('milestone-midnight')).toBeTruthy();
    expect(screen.getAllByTestId('prayer-arch-card').length).toBe(5);
    expect(screen.getByTestId('fajr-sunrise-meta').textContent).toContain('Sunrise');

    // Collapsing hides the panel cleanly
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('prayer-all-times-panel')).toBeNull();
  });

  it('opens location modal, searches a city, and updates displayed city, method, and prayer times', () => {
    const store = createStore({ locationMode: 'city', selectedCityId: 'tehran' });
    renderRibbon(store);

    const tehranFajr = screen.getByTestId('prayer-time-fajr').textContent;
    fireEvent.click(screen.getByTestId('prayer-location-trigger'));
    expect(screen.getByTestId('prayer-location-modal')).toBeTruthy();

    fireEvent.change(screen.getByTestId('prayer-city-search'), { target: { value: 'London' } });
    fireEvent.click(screen.getByTestId('prayer-city-option-london'));

    expect(screen.getByTestId('prayer-location-name').textContent).toBe('London');
    expect(screen.getByTestId('prayer-method-name').textContent).toBe('Muslim World League');
    expect(screen.getByTestId('prayer-time-fajr').textContent).not.toBe(tehranFajr);

    fireEvent.click(screen.getByTestId('prayer-location-trigger'));
    fireEvent.change(screen.getByTestId('prayer-city-search'), { target: { value: 'مشهد' } });
    fireEvent.click(screen.getByTestId('prayer-city-option-mashhad'));
    expect(screen.getByTestId('prayer-location-name').textContent).toBe('Mashhad');
  });

  it('allows switching calculation method, asr school, time format, and resetting location', () => {
    const store = createStore({ locationMode: 'city', selectedCityId: 'tehran' });
    renderRibbon(store);

    fireEvent.click(screen.getByTestId('prayer-location-trigger'));
    fireEvent.change(screen.getByTestId('prayer-city-search'), {
      target: { value: 'zzzz-unknown-city' },
    });
    expect(screen.getByText('No matching cities found')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Calculation' }));
    fireEvent.click(screen.getByTestId(`prayer-method-option-${CalculationMethodId.JAFARI}`));
    fireEvent.click(screen.getByRole('radio', { name: 'Hanafi' }));
    fireEvent.click(screen.getByRole('radio', { name: '24-hour' }));

    expect(store.getState().prayerTimes.calculationMethod).toBe(CalculationMethodId.JAFARI);
    expect(store.getState().prayerTimes.asrSchool).toBe('HANAFI');
    expect(store.getState().prayerTimes.timeFormat).toBe('24h');
    expect(screen.getByTestId('prayer-method-name').textContent).toBe('Shia Ithna-Ashari (Qom)');

    fireEvent.click(screen.getByRole('tab', { name: 'City' }));
    fireEvent.click(screen.getByTestId('prayer-reset-auto-btn'));
    expect(store.getState().prayerTimes.locationMode).toBe('auto');
  });
});
