import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TranslationViewVerse from './index';

import QuranReaderStyles from '@/redux/types/QuranReaderStyles';
import { MushafLines, QuranFont, QuranReaderDataType } from '@/types/QuranReader';
import { VersesResponse } from 'types/ApiResponses';

const mockUseDedupedFetchVerse = vi.fn();

vi.mock('./hooks/useDedupedFetchVerse', () => ({
  default: (...args: unknown[]) => mockUseDedupedFetchVerse(...args),
}));
vi.mock('./TranslationPageVerse', () => ({
  default: ({ verse }: { verse: { id: number } }) => (
    <div data-testid="translation-page-verse">{String(verse.id)}</div>
  ),
}));
vi.mock('../TranslationViewCellSkeleton', () => ({
  default: () => <div data-testid="translation-skeleton" />,
}));
vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));
vi.mock('@/icons/retry.svg', () => ({ default: () => <span data-testid="retry-icon" /> }));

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

const mockInitialData: VersesResponse = {
  pagination: { perPage: 10, currentPage: 1, nextPage: null, totalRecords: 0, totalPages: 1 },
  verses: [],
};

const baseProps = {
  quranReaderStyles: mockStyles,
  selectedTranslations: [131],
  setApiPageToVersesMap: vi.fn(),
  quranReaderDataType: QuranReaderDataType.Chapter,
  wordByWordLocale: 'en',
  reciterId: 7,
  resourceId: '1',
  initialData: mockInitialData,
  verseIdx: 10,
  totalVerses: 20,
};

describe('TranslationViewVerse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('renders TranslationPageVerse when verse is available', () => {
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: { id: 42 },
      firstVerseInPage: { id: 42 },
      bookmarksRangeUrl: null,
      error: undefined,
      isValidating: false,
      mutate: vi.fn(),
    });
    render(<TranslationViewVerse {...baseProps} />);
    expect(screen.getByTestId('translation-page-verse').textContent).toBe('42');
  });

  it('renders TranslationPageVerse instead of Error when verse exists alongside error', () => {
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: { id: 42 },
      firstVerseInPage: { id: 42 },
      bookmarksRangeUrl: null,
      error: new Error('fail'),
      isValidating: false,
      mutate: vi.fn(),
    });
    render(<TranslationViewVerse {...baseProps} />);
    expect(screen.getByTestId('translation-page-verse').textContent).toBe('42');
    expect(screen.queryByText('error.general')).toBeNull();
  });

  it('renders skeleton when loading or revalidating without verse', () => {
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: null,
      firstVerseInPage: null,
      bookmarksRangeUrl: null,
      error: new Error('fail'),
      isValidating: true,
      mutate: vi.fn(),
    });
    render(<TranslationViewVerse {...baseProps} />);
    expect(screen.getByTestId('translation-skeleton')).toBeTruthy();
    expect(screen.queryByText('error.general')).toBeNull();
  });

  it('renders Error and invokes mutate with zero args on Retry', () => {
    const mockMutate = vi.fn();
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: null,
      firstVerseInPage: null,
      bookmarksRangeUrl: null,
      error: new Error('fail'),
      isValidating: false,
      mutate: mockMutate,
    });
    render(<TranslationViewVerse {...baseProps} />);
    expect(screen.getByText('error.general')).toBeTruthy();
    expect(screen.queryByTestId('translation-skeleton')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate).toHaveBeenCalledWith();
  });

  it('renders offline message when error is OFFLINE', () => {
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: null,
      firstVerseInPage: null,
      isFirstVerseInPage: true,
      bookmarksRangeUrl: null,
      error: new Error('OFFLINE'),
      isValidating: false,
      mutate: vi.fn(),
    });
    render(<TranslationViewVerse {...baseProps} />);
    expect(screen.getByText('error.offline')).toBeTruthy();
  });

  it('does not stack duplicate Error blocks for non-first verses in a failed page', () => {
    mockUseDedupedFetchVerse.mockReturnValue({
      verse: null,
      firstVerseInPage: null,
      isFirstVerseInPage: false,
      bookmarksRangeUrl: null,
      error: new Error('fail'),
      isValidating: false,
      mutate: vi.fn(),
    });
    const { container } = render(<TranslationViewVerse {...baseProps} verseIdx={11} />);
    expect(container.firstChild).toBeNull();
  });
});
