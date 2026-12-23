/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import HeroQuickRail from './HeroQuickRail';

import useHasMounted from '@/hooks/useHasMounted';
import useResumeReadingTarget from '@/hooks/useResumeReadingTarget';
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

vi.mock('@/hooks/useHasMounted', () => ({
  default: vi.fn(() => true),
}));

vi.mock('@/hooks/useResumeReadingTarget', () => ({
  default: vi.fn(),
}));

vi.mock('@/icons/book-open.svg', () => ({
  default: () => <svg data-testid="icon-book-open" />,
}));

vi.mock('@/icons/moon-outline.svg', () => ({
  default: () => <svg data-testid="icon-moon-outline" />,
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
}));

vi.mock('@/utils/spiritualTime', () => ({
  isFriday: vi.fn(() => false),
  isNightTime: vi.fn(() => false),
}));

const createTestStore = () =>
  configureStore({
    reducer: {
      sidebarNavigation: sidebarNavigationSlice.reducer,
    },
  });

describe('HeroQuickRail', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
    vi.mocked(useHasMounted).mockReturnValue(true);
    vi.mocked(isFriday).mockReturnValue(false);
    vi.mocked(isNightTime).mockReturnValue(false);
    vi.mocked(useResumeReadingTarget).mockReturnValue({
      href: '/al-fatihah?startingVerse=1',
      surahNumber: 1,
      surahName: 'Al-Fatihah',
      verseNumber: undefined,
      pageNumber: undefined,
      isContinueReading: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  const renderRail = () =>
    render(
      <Provider store={store}>
        <HeroQuickRail />
      </Provider>,
    );

  it('renders Start Reading pill, 3 calligraphic surah chips, and 114 Surahs button by default', () => {
    renderRail();

    const continueBtn = screen.getByTestId('hero-continue-reading-btn');
    expect(continueBtn.getAttribute('href')).toBe('/al-fatihah?startingVerse=1');
    expect(continueBtn.textContent).toContain('Start Reading · Al-Fatihah');

    expect(screen.getByTestId('hero-quick-chip-yaseen').getAttribute('href')).toBe('/ya-sin');
    expect(screen.getByTestId('hero-quick-chip-yaseen').textContent).toContain('036');
    expect(screen.getByTestId('hero-quick-chip-yaseen').textContent).toContain('Yaseen');

    expect(screen.getByTestId('hero-quick-chip-mulk').getAttribute('href')).toBe('/al-mulk');
    expect(screen.getByTestId('hero-quick-chip-mulk').textContent).toContain('067');

    expect(screen.getByTestId('hero-quick-chip-kahf').getAttribute('href')).toBe('/al-kahf');
    expect(screen.getByTestId('hero-quick-chip-kahf').textContent).toContain('018');

    const exploreBtn = screen.getByTestId('hero-explore-surahs-btn');
    expect(exploreBtn.textContent).toBe('114 Surahs');
  });

  it('renders Continue · Surah X:Y pill when user has an active reading target', () => {
    vi.mocked(useResumeReadingTarget).mockReturnValue({
      href: '/al-baqarah?startingVerse=142',
      surahNumber: 2,
      surahName: 'Al-Baqarah',
      verseNumber: 142,
      pageNumber: undefined,
      isContinueReading: true,
    });

    renderRail();

    const continueBtn = screen.getByTestId('hero-continue-reading-btn');
    expect(continueBtn.getAttribute('href')).toBe('/al-baqarah?startingVerse=142');
    expect(continueBtn.textContent).toContain('Continue · Al-Baqarah 2:142');
  });

  it('keeps showing the page number for resolved page bookmarks even when verseNumber is populated', () => {
    vi.mocked(useResumeReadingTarget).mockReturnValue({
      href: '/page/42',
      surahNumber: 2,
      surahName: 'Al-Baqarah',
      verseNumber: 253,
      pageNumber: 42,
      isContinueReading: true,
    });

    renderRail();

    const continueBtn = screen.getByTestId('hero-continue-reading-btn');
    expect(continueBtn.getAttribute('href')).toBe('/page/42');
    expect(continueBtn.textContent).toContain('Continue · Al-Baqarah · Page 42');
  });

  it('shows Friday marker on Al-Kahf chip when isFriday returns true', () => {
    vi.mocked(isFriday).mockReturnValue(true);

    renderRail();

    expect(screen.getByTestId('quick-rail-friday-marker').textContent).toBe('Friday');
  });

  it('shows Night crescent marker on Al-Mulk chip when isNightTime returns true', () => {
    vi.mocked(isNightTime).mockReturnValue(true);

    renderRail();

    expect(screen.getByTestId('quick-rail-night-marker').textContent).toContain('Night');
    expect(screen.getByTestId('icon-moon-outline')).toBeTruthy();
  });

  it('dispatches sidebar navigation and logs analytics events on clicks', () => {
    renderRail();

    fireEvent.click(screen.getByTestId('hero-continue-reading-btn'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_continue_reading');

    fireEvent.click(screen.getByTestId('hero-quick-chip-yaseen'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_quick_jump', { surah: 'yaseen' });

    expect(store.getState().sidebarNavigation.isVisible).toBe(false);
    fireEvent.click(screen.getByTestId('hero-explore-surahs-btn'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_explore_surahs');
    expect(store.getState().sidebarNavigation.isVisible).toBe(true);
  });
});
