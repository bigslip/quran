/* eslint-disable max-lines, react-func/max-lines-per-function */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import QuickFontSizeControl from './QuickFontSizeControl';
import QuickThemeToggle, { getNextCycleTheme } from './QuickThemeToggle';
import QuickTranslationPill from './QuickTranslationPill';

import { setIsSettingsDrawerOpen, setSettingsView, SettingsView } from '@/redux/slices/navbar';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import {
  decreaseQuranTextFontScale,
  decreaseTranslationFontScale,
  increaseQuranTextFontScale,
  increaseTranslationFontScale,
  MAXIMUM_QURAN_FONT_STEP,
  MAXIMUM_TRANSLATIONS_FONT_STEP,
  MINIMUM_FONT_STEP,
} from '@/redux/slices/QuranReader/styles';
import { setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import { ReadingPreference } from '@/types/QuranReader';
import PreferenceGroup from 'types/auth/PreferenceGroup';

const mockDispatch = vi.fn();
const mockOnSettingsChange = vi.fn();

interface MockReduxState {
  quranReaderStyles: {
    quranTextFontScale: number;
    translationFontScale: number;
  };
  readingPreferences: {
    readingPreference: ReadingPreference;
  };
  translations: {
    selectedTranslations: number[];
  };
  theme: {
    type: ThemeType;
  };
}

let mockState: MockReduxState;
let mockLang = 'en';
let mockSwrData: { translations: any[] } | undefined;

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    lang: mockLang,
    t: (key: string, query?: unknown, options?: { default?: string }) =>
      query !== undefined ? options?.default ?? key : options?.default ?? key,
  }),
}));

vi.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: MockReduxState) => unknown) => selector(mockState),
  shallowEqual: () => false,
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: () => ({
    actions: {
      onSettingsChange: mockOnSettingsChange,
    },
    isLoading: false,
  }),
}));

vi.mock('swr/immutable', () => ({
  default: () => ({
    data: mockSwrData,
    error: undefined,
    isValidating: false,
  }),
}));

vi.mock('@/utils/eventLogger', () => ({
  logEvent: vi.fn(),
  logValueChange: vi.fn(),
}));

vi.mock('@/icons/chevron-down.svg', () => ({ default: () => <span data-testid="chevron-icon" /> }));
vi.mock('@/icons/sun-outline.svg', () => ({ default: () => <span data-testid="sun-icon" /> }));
vi.mock('@/icons/moon-outline.svg', () => ({ default: () => <span data-testid="moon-icon" /> }));
vi.mock('@/icons/sunset.svg', () => ({ default: () => <span data-testid="sunset-icon" /> }));
vi.mock('@/icons/auto.svg', () => ({ default: () => <span data-testid="auto-icon" /> }));

describe('ContextMenu Quick Controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLang = 'en';
    mockState = {
      quranReaderStyles: {
        quranTextFontScale: 3,
        translationFontScale: 3,
      },
      readingPreferences: {
        readingPreference: ReadingPreference.Translation,
      },
      translations: {
        selectedTranslations: [20],
      },
      theme: {
        type: ThemeType.Light,
      },
    };
    mockSwrData = {
      translations: [
        {
          id: 20,
          name: 'Saheeh International',
          languageName: 'english',
          translatedName: { name: 'Sahih International', languageName: 'english' },
        },
        {
          id: 19,
          name: 'M. Pickthall',
          languageName: 'english',
          translatedName: { name: 'M. Pickthall', languageName: 'english' },
        },
        {
          id: 841,
          name: 'Makarem Shirazi',
          languageName: 'persian',
          translatedName: { name: 'ناصر مکارم شیرازی', languageName: 'persian' },
        },
      ],
    };
  });

  afterEach(() => {
    cleanup();
  });

  describe('QuickFontSizeControl', () => {
    it('scales both quranTextFontScale and translationFontScale in lockstep in Translation mode', () => {
      render(<QuickFontSizeControl />);

      fireEvent.click(screen.getByTestId('quick-font-size-increase'));

      expect(mockOnSettingsChange).toHaveBeenCalledTimes(2);
      expect(mockOnSettingsChange).toHaveBeenNthCalledWith(
        1,
        'quranTextFontScale',
        4,
        increaseQuranTextFontScale(),
        decreaseQuranTextFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
      expect(mockOnSettingsChange).toHaveBeenNthCalledWith(
        2,
        'translationFontScale',
        4,
        increaseTranslationFontScale(),
        decreaseTranslationFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    });

    it('scales only quranTextFontScale in Arabic Reading mode', () => {
      mockState.readingPreferences.readingPreference = ReadingPreference.Reading;
      render(<QuickFontSizeControl />);

      fireEvent.click(screen.getByTestId('quick-font-size-decrease'));

      expect(mockOnSettingsChange).toHaveBeenCalledTimes(1);
      expect(mockOnSettingsChange).toHaveBeenCalledWith(
        'quranTextFontScale',
        2,
        decreaseQuranTextFontScale(),
        increaseQuranTextFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    });

    it('disables decrease button at MINIMUM_FONT_STEP and increase button at MAXIMUM steps', () => {
      mockState.quranReaderStyles = {
        quranTextFontScale: MINIMUM_FONT_STEP,
        translationFontScale: MINIMUM_FONT_STEP,
      };
      const { rerender } = render(<QuickFontSizeControl />);

      expect((screen.getByTestId('quick-font-size-decrease') as HTMLButtonElement).disabled).toBe(
        true,
      );
      expect((screen.getByTestId('quick-font-size-increase') as HTMLButtonElement).disabled).toBe(
        false,
      );

      mockState.quranReaderStyles = {
        quranTextFontScale: MAXIMUM_QURAN_FONT_STEP,
        translationFontScale: MAXIMUM_TRANSLATIONS_FONT_STEP,
      };
      rerender(<QuickFontSizeControl />);

      expect((screen.getByTestId('quick-font-size-increase') as HTMLButtonElement).disabled).toBe(
        true,
      );
      expect((screen.getByTestId('quick-font-size-decrease') as HTMLButtonElement).disabled).toBe(
        false,
      );
    });

    it('allows increasing remaining scale when only one scale is at maximum in lockstep mode', () => {
      mockState.quranReaderStyles = {
        quranTextFontScale: MAXIMUM_QURAN_FONT_STEP,
        translationFontScale: 5,
      };
      render(<QuickFontSizeControl />);

      const increaseBtn = screen.getByTestId('quick-font-size-increase') as HTMLButtonElement;
      expect(increaseBtn.disabled).toBe(false);

      fireEvent.click(increaseBtn);

      expect(mockOnSettingsChange).toHaveBeenCalledTimes(1);
      expect(mockOnSettingsChange).toHaveBeenCalledWith(
        'translationFontScale',
        6,
        increaseTranslationFontScale(),
        decreaseTranslationFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    });
  });

  describe('QuickTranslationPill', () => {
    it('displays active translation language badge and name in LTR and opens Translation settings view', () => {
      render(<QuickTranslationPill />);

      const pill = screen.getByTestId('quick-translation-pill');
      expect(pill.textContent).toContain('EN');
      expect(pill.textContent).toContain('Sahih International');

      fireEvent.click(pill);

      expect(mockDispatch).toHaveBeenCalledWith(setSettingsView(SettingsView.Translation));
      expect(mockDispatch).toHaveBeenCalledWith(setIsSettingsDrawerOpen(true));
    });

    it('displays localized native translation name and Persian code in RTL locale', () => {
      mockLang = 'fa';
      mockState.translations.selectedTranslations = [841];

      render(<QuickTranslationPill />);

      const pill = screen.getByTestId('quick-translation-pill');
      expect(pill.textContent).toContain('FA');
      expect(pill.textContent).toContain('ناصر مکارم شیرازی');
    });

    it('shows localized extra count when multiple translations are selected', () => {
      mockState.translations.selectedTranslations = [20, 19];

      render(<QuickTranslationPill />);

      const pill = screen.getByTestId('quick-translation-pill');
      expect(pill.textContent).toContain('Sahih International');
      expect(pill.textContent).toContain('+1');
    });

    it('shows fallback label when no translations are selected', () => {
      mockState.translations.selectedTranslations = [];

      render(<QuickTranslationPill />);

      expect(screen.getByTestId('quick-translation-pill').textContent).toContain(
        'No translation selected',
      );
    });
  });

  describe('QuickThemeToggle', () => {
    it('cycles Light -> Dark -> Sepia -> Light', () => {
      expect(getNextCycleTheme(ThemeType.Light)).toBe(ThemeType.Dark);
      expect(getNextCycleTheme(ThemeType.Dark)).toBe(ThemeType.Sepia);
      expect(getNextCycleTheme(ThemeType.Sepia)).toBe(ThemeType.Light);
    });

    it('persists next theme via usePersistPreferenceGroup and resets loaded font faces', () => {
      mockState.theme.type = ThemeType.Light;
      render(<QuickThemeToggle />);

      const button = screen.getByTestId('quick-theme-toggle');
      expect(button.getAttribute('data-theme-type')).toBe(ThemeType.Light);
      expect(screen.getByTestId('sun-icon')).toBeDefined();

      fireEvent.click(button);

      expect(mockOnSettingsChange).toHaveBeenCalledWith(
        'type',
        ThemeType.Dark,
        setTheme(ThemeType.Dark),
        setTheme(ThemeType.Light),
        PreferenceGroup.THEME,
      );
      expect(mockDispatch).toHaveBeenCalledWith(resetLoadedFontFaces());
    });
  });
});
