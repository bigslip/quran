import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PageContainer from './PageContainer';

import QuranReaderStyles from '@/redux/types/QuranReaderStyles';
import { MushafLines, QuranFont, ReadingPreference } from '@/types/QuranReader';
import Verse from 'types/Verse';

const mockUseSWRImmutable = vi.fn();
const mockUseIsUsingDefaultSettings = vi.fn();
vi.mock('react-redux', () => ({
  useSelector: vi.fn((fn) => {
    try {
      return fn({ persistGateHydration: { isHydrationComplete: true } });
    } catch {
      return true;
    }
  }),
}));
vi.mock('swr/immutable', () => ({ default: (...args: unknown[]) => mockUseSWRImmutable(...args) }));
vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));
vi.mock('@/icons/retry.svg', () => ({ default: () => <span data-testid="retry-icon" /> }));
vi.mock('@/hooks/auth/useIsLoggedIn', () => ({ default: () => ({ isLoggedIn: false }) }));
vi.mock('@/hooks/useIsUsingDefaultSettings', () => ({
  default: () => mockUseIsUsingDefaultSettings(),
}));
vi.mock('@/redux/defaultSettings/util', () => ({
  getTranslationsInitialState: () => ({ selectedTranslations: [] }),
}));
vi.mock('@/redux/slices/QuranReader/readingPreferences', () => ({
  selectValidatedReadingTranslation: vi.fn(),
}));
vi.mock('@/redux/slices/QuranReader/translations', () => ({ selectSelectedTranslations: vi.fn() }));
vi.mock('./Page', () => ({
  default: (props: Record<string, unknown>) => (
    <div data-testid="page" aria-hidden={props['aria-hidden'] as boolean | undefined} />
  ),
}));
vi.mock('./ReadingViewSkeleton', () => ({ default: () => <div data-testid="skeleton" /> }));

const mockVerse: Verse = {
  id: 1,
  verseNumber: 1,
  chapterId: 1,
  pageNumber: 1,
  juzNumber: 1,
  hizbNumber: 1,
  rubNumber: 1,
  rubElHizbNumber: 1,
  verseKey: '1:1',
  verseIndex: 0,
  words: [],
  sajdahNumber: null,
  sajdahType: null,
  translations: [],
};
const mockStyles: QuranReaderStyles = {
  tafsirFontScale: 3,
  reflectionFontScale: 3,
  lessonFontScale: 3,
  translationFontScale: 3,
  quranTextFontScale: 3,
  wordByWordFontScale: 3,
  qnaFontScale: 3,
  surahInfoFontScale: 3,
  hadithFontScale: 3,
  layersFontScale: 3,
  quranFont: QuranFont.QPCHafs,
  mushafLines: MushafLines.SixteenLines,
  isUsingDefaultFont: true,
  showTajweedRules: false,
};
const baseProps: React.ComponentProps<typeof PageContainer> = {
  pagesVersesRange: { 1: { from: '1:1', to: '1:1', firstVerseKey: '1:1', lastVerseKey: '1:1' } },
  quranReaderStyles: mockStyles,
  reciterId: 7,
  lang: 'en',
  wordByWordLocale: 'en',
  pageIndex: 0,
  setMushafPageToVersesMap: vi.fn(),
  initialData: {
    pagination: { perPage: 10, currentPage: 1, nextPage: null, totalRecords: 1, totalPages: 1 },
    verses: [mockVerse],
  },
  readingPreference: ReadingPreference.Reading,
};
const mockSwr = (overrides: Record<string, unknown>): void => {
  mockUseSWRImmutable.mockReturnValue({
    data: undefined,
    error: undefined,
    isValidating: false,
    mutate: vi.fn(),
    ...overrides,
  });
};

describe('PageContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseIsUsingDefaultSettings.mockReturnValue(false);
    mockSwr({ data: [mockVerse] });
  });
  afterEach(cleanup);

  it('spreads props and passes undefined fallbackData without revalidateOnMount', () => {
    render(<PageContainer {...baseProps} data-testid="page-container" aria-hidden="true" />);
    expect(screen.getByTestId('page').getAttribute('aria-hidden')).toBe('true');
    const swrConfig = mockUseSWRImmutable.mock.calls[0][2];
    expect(swrConfig.fallbackData).toBeUndefined();
    expect(swrConfig).not.toHaveProperty('revalidateOnMount');
  });

  it('passes initialVerses fallbackData without revalidateOnMount when default settings', () => {
    mockUseIsUsingDefaultSettings.mockReturnValue(true);
    render(<PageContainer {...baseProps} pageIndex={0} />);
    const swrConfig = mockUseSWRImmutable.mock.calls[0][2];
    expect(swrConfig.fallbackData).toEqual(baseProps.initialData.verses);
    expect(swrConfig).not.toHaveProperty('revalidateOnMount');
  });

  it('renders skeleton while loading and handles error -> retry -> repeat fail -> offline', () => {
    const mockMutate = vi.fn();
    mockSwr({ isValidating: true });
    const { rerender } = render(<PageContainer {...baseProps} pageIndex={1} />);
    expect(screen.getByTestId('skeleton')).toBeTruthy();

    mockSwr({ error: new Error('fail'), mutate: mockMutate });
    rerender(<PageContainer {...baseProps} pageIndex={1} data-testid="err-container" />);
    expect(screen.getByTestId('err-container')).toBeTruthy();
    expect(screen.getByText('error.general')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(mockMutate).toHaveBeenCalledWith();

    mockSwr({ error: new Error('fail'), isValidating: true, mutate: mockMutate });
    rerender(<PageContainer {...baseProps} pageIndex={1} data-phase="retry" />);
    expect(screen.getByTestId('skeleton')).toBeTruthy();

    mockSwr({ error: new Error('fail'), isValidating: false, mutate: mockMutate });
    rerender(<PageContainer {...baseProps} pageIndex={1} data-phase="repeat-fail" />);
    expect(screen.getByText('error.general')).toBeTruthy();

    mockSwr({ error: new Error('OFFLINE'), isValidating: false });
    rerender(<PageContainer {...baseProps} pageIndex={1} data-phase="offline" />);
    expect(screen.getByText('error.offline')).toBeTruthy();
  });

  it('preserves Page rendering when cached verses or initialData exist despite SWR error', () => {
    mockSwr({ data: [mockVerse], error: new Error('fail') });
    const { rerender } = render(<PageContainer {...baseProps} pageIndex={1} />);
    expect(screen.getByTestId('page')).toBeTruthy();
    expect(screen.queryByText('error.general')).toBeNull();

    mockUseIsUsingDefaultSettings.mockReturnValue(true);
    mockSwr({ data: undefined, error: new Error('fail') });
    rerender(<PageContainer {...baseProps} pageIndex={0} data-phase="initial" />);
    expect(screen.getByTestId('page')).toBeTruthy();
    expect(screen.queryByText('error.general')).toBeNull();
  });
});
