/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import HomePageHero from './HomePageHero';

import useResumeReadingTarget from '@/hooks/useResumeReadingTarget';
import { navbarSlice } from '@/redux/slices/navbar';
import { sidebarNavigationSlice } from '@/redux/slices/QuranReader/sidebarNavigation';
import { logButtonClick } from '@/utils/eventLogger';
import { isFriday, isNightTime } from '@/utils/spiritualTime';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (
      key: string,
      query?: Record<string, string | number> | null,
      options?: { default?: string },
    ) => options?.default || (query ? key : key),
    lang: 'en',
  }),
}));

vi.mock('./HeroCalligraphyHeader/HeroCalligraphyHeader', () => ({
  default: () => <header data-testid="hero-calligraphy-header" />,
}));

vi.mock('./LivingAyahCard/LivingAyahCard', () => ({
  default: () => <section data-testid="living-ayah-card" />,
}));

vi.mock('@/hooks/useHasMounted', () => ({
  default: () => true,
}));

vi.mock('@/hooks/useResumeReadingTarget', () => ({
  default: vi.fn(),
}));

vi.mock('@/icons/search.svg', () => ({
  default: () => <svg data-testid="icon-search" />,
}));

vi.mock('@/icons/book-open.svg', () => ({
  default: () => <svg data-testid="icon-book-open" />,
}));

vi.mock('@/icons/moon-outline.svg', () => ({
  default: () => <svg data-testid="icon-moon-outline" />,
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
  logValueChange: vi.fn(),
  logEvent: vi.fn(),
}));

vi.mock('@/utils/spiritualTime', () => ({
  getTimeOfDayPeriod: vi.fn(() => 'morning'),
  isFriday: vi.fn(() => false),
  isNightTime: vi.fn(() => false),
}));

const createTestStore = () =>
  configureStore({
    reducer: {
      navbar: navbarSlice.reducer,
      sidebarNavigation: sidebarNavigationSlice.reducer,
    },
  });

describe('HomePageHero Component', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
    vi.mocked(isFriday).mockReturnValue(false);
    vi.mocked(isNightTime).mockReturnValue(false);
    vi.mocked(useResumeReadingTarget).mockReturnValue({
      href: '/al-baqarah?startingVerse=142',
      surahNumber: 2,
      surahName: 'Al-Baqarah',
      verseNumber: 142,
      pageNumber: undefined,
      isContinueReading: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('composes calligraphy header, living ayah card, command bar, and quick rail', () => {
    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    expect(screen.getByTestId('hero-calligraphy-header')).toBeTruthy();
    expect(screen.getByTestId('living-ayah-card')).toBeTruthy();
    expect(screen.getByTestId('sanctuary-command-bar')).toBeTruthy();
    expect(screen.getByTestId('hero-quick-rail')).toBeTruthy();

    const continueBtn = screen.getByTestId('hero-continue-reading-btn');
    expect(continueBtn.getAttribute('href')).toBe('/al-baqarah?startingVerse=142');
    expect(continueBtn.textContent).toContain('Continue · Al-Baqarah 2:142');

    expect(screen.getByTestId('hero-quick-chip-yaseen')).toBeTruthy();
    expect(screen.getByTestId('hero-quick-chip-mulk')).toBeTruthy();
    expect(screen.getByTestId('hero-quick-chip-kahf')).toBeTruthy();
    expect(screen.getByTestId('hero-explore-surahs-btn').textContent).toBe('114 Surahs');
  });

  it('handles quick jump chip clicks and logs analytics events', () => {
    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('hero-quick-chip-yaseen'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_quick_jump', { surah: 'yaseen' });
  });

  it('handles continue reading button click and logs analytics event', () => {
    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('hero-continue-reading-btn'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_continue_reading');
  });

  it('handles explore 114 surahs button click, opens sidebar navigation, and logs event', () => {
    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    expect(store.getState().sidebarNavigation.isVisible).toBe(false);

    fireEvent.click(screen.getByTestId('hero-explore-surahs-btn'));

    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_explore_surahs');
    expect(store.getState().sidebarNavigation.isVisible).toBe(true);
  });

  it('displays Friday contextual marker on Al-Kahf chip when isFriday returns true', () => {
    vi.mocked(isFriday).mockReturnValue(true);

    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    expect(screen.getByTestId('quick-rail-friday-marker').textContent).toBe('Friday');
  });

  it('displays Night contextual marker on Al-Mulk chip when isNightTime returns true', () => {
    vi.mocked(isNightTime).mockReturnValue(true);

    render(
      <Provider store={store}>
        <HomePageHero />
      </Provider>,
    );

    expect(screen.getByTestId('quick-rail-night-marker').textContent).toContain('Night');
  });
});
