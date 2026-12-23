/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import HeroCalligraphyHeader from './HeroCalligraphyHeader';

import useHasMounted from '@/hooks/useHasMounted';
import usePrayerTimes from '@/hooks/usePrayerTimes';
import { getTimeOfDayPeriod, isFriday } from '@/utils/spiritualTime';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string) => key,
    lang: 'en',
  }),
}));

vi.mock('@/hooks/useHasMounted', () => ({
  default: vi.fn(() => true),
}));

vi.mock('@/hooks/usePrayerTimes', () => ({
  default: vi.fn(() => ({
    isReady: true,
    hijriDate: '14 Jumada al-Thani 1447',
    locationDisplayName: 'Tehran',
  })),
}));

vi.mock('@/icons/moon-outline.svg', () => ({
  default: () => <svg data-testid="crescent-icon" />,
}));

vi.mock('@/utils/spiritualTime', () => ({
  getTimeOfDayPeriod: vi.fn(() => 'morning'),
  isFriday: vi.fn(() => false),
}));

describe('HeroCalligraphyHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useHasMounted).mockReturnValue(true);
    vi.mocked(isFriday).mockReturnValue(false);
    vi.mocked(getTimeOfDayPeriod).mockReturnValue('morning');
    vi.mocked(usePrayerTimes).mockReturnValue({
      isReady: true,
      hijriDate: '14 Jumada al-Thani 1447',
      locationDisplayName: 'Tehran',
    } as ReturnType<typeof usePrayerTimes>);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders greeting, crescent icon, Hijri date, resolved city, calligraphy, and divider', () => {
    const { container } = render(<HeroCalligraphyHeader />);

    expect(screen.getByTestId('hero-calligraphy-header')).toBeTruthy();
    expect(screen.getByTestId('crescent-icon')).toBeTruthy();
    expect(screen.getByText('greeting-morning')).toBeTruthy();
    expect(screen.getByTestId('hero-hijri-date').textContent).toBe('14 Jumada al-Thani 1447');
    expect(screen.getByTestId('hero-location-name').textContent).toBe('Tehran');

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('hero.al-quran-al-karim');

    const decorativeSvgs = container.querySelectorAll('svg[aria-hidden="true"]');
    expect(decorativeSvgs.length).toBeGreaterThanOrEqual(2);
  });

  it('renders Friday greeting when isFriday is true', () => {
    vi.mocked(isFriday).mockReturnValue(true);

    render(<HeroCalligraphyHeader />);

    expect(screen.getByText('greeting-friday')).toBeTruthy();
  });

  it('hides client-only Hijri date and city before hydration to avoid SSR mismatch', () => {
    vi.mocked(useHasMounted).mockReturnValue(false);
    vi.mocked(usePrayerTimes).mockReturnValue({
      isReady: false,
      hijriDate: '',
      locationDisplayName: '',
    } as ReturnType<typeof usePrayerTimes>);

    render(<HeroCalligraphyHeader />);

    expect(screen.getByText('greeting')).toBeTruthy();
    expect(screen.queryByTestId('hero-hijri-date')).toBeNull();
    expect(screen.queryByTestId('hero-location-name')).toBeNull();
  });

  it('does not render any pulsing status indicator dot', () => {
    const { container } = render(<HeroCalligraphyHeader />);

    expect(container.querySelector('[class*="Pulse"]')).toBeNull();
  });
});
