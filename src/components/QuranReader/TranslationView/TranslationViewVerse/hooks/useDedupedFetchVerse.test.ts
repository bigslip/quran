import React from 'react';

import { act, renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useDedupedFetchVerse from './useDedupedFetchVerse';

import { verseFetcher } from '@/components/QuranReader/api';
import QuranReaderStyles from '@/redux/types/QuranReaderStyles';
import { VersesResponse } from '@/types/ApiResponses';
import { Mushaf, MushafLines, QuranFont, QuranReaderDataType } from '@/types/QuranReader';
import Verse from 'types/Verse';

const mockUseIsUsingDefaultSettings = vi.fn();

vi.mock('next/router', () => ({ useRouter: () => ({ query: {} }) }));
vi.mock('next-translate/useTranslation', () => ({ default: () => ({ lang: 'en' }) }));
vi.mock('react-redux', () => ({ useSelector: vi.fn(() => true) }));
vi.mock('@/hooks/useIsUsingDefaultSettings', () => ({
  default: () => mockUseIsUsingDefaultSettings(),
}));
vi.mock('@/utils/auth/login', () => ({ isLoggedIn: () => false }));
vi.mock('@/components/QuranReader/api', () => ({
  getTranslationViewRequestKey: () => '/api/verses/page/2',
  verseFetcher: vi.fn(),
}));

const wrapper = ({ children }: { children: React.ReactNode }): JSX.Element =>
  React.createElement(
    SWRConfig,
    { value: { provider: () => new Map(), dedupingInterval: 0 } },
    children,
  );

const createVerse = (id: number, verseNumber: number): Verse => ({
  id,
  verseNumber,
  chapterId: 1,
  pageNumber: 1,
  juzNumber: 1,
  hizbNumber: 1,
  rubNumber: 1,
  rubElHizbNumber: 1,
  verseKey: `1:${verseNumber}`,
  verseIndex: verseNumber - 1,
  words: [],
  sajdahNumber: null,
  sajdahType: null,
});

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

const createInitialData = (): VersesResponse => ({
  pagination: { perPage: 10, currentPage: 1, nextPage: null, totalRecords: 1, totalPages: 1 },
  verses: [createVerse(1, 1)],
});

const createParams = (verseIdx = 10) => ({
  quranReaderDataType: QuranReaderDataType.Chapter,
  wordByWordLocale: 'en',
  reciterId: 7,
  resourceId: '1',
  selectedTranslations: [131],
  mushafId: Mushaf.QCFV2,
  setApiPageToVersesMap: vi.fn(),
  verseIdx,
  quranReaderStyles: mockStyles,
  initialData: createInitialData(),
});

describe('useDedupedFetchVerse error and retry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseIsUsingDefaultSettings.mockReturnValue(false);
  });

  it('exposes error, handles repeat retry failure without corrupting map, and recovers', async () => {
    const sampleVerse = createVerse(11, 11);
    const params = createParams(10);
    vi.mocked(verseFetcher)
      .mockRejectedValueOnce(new Error('network error'))
      .mockRejectedValueOnce(new Error('second failure'))
      .mockResolvedValueOnce([sampleVerse]);

    const { result } = renderHook(() => useDedupedFetchVerse(params), { wrapper });
    expect(result.current.isValidating).toBe(true);
    await waitFor(() => expect(result.current.error?.message).toBe('network error'));
    expect(result.current.isValidating).toBe(false);
    expect(params.setApiPageToVersesMap).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.mutate();
    });
    await waitFor(() => expect(result.current.error?.message).toBe('second failure'));
    expect(result.current.isValidating).toBe(false);
    expect(params.setApiPageToVersesMap).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.mutate();
    });
    await waitFor(() => expect(result.current.verse).toEqual(sampleVerse));
    expect(result.current.error).toBeUndefined();
    expect(params.setApiPageToVersesMap).toHaveBeenCalled();
  });
});

describe('useDedupedFetchVerse stale cache and initialData fallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preserves stale cached verses if revalidation errors', async () => {
    mockUseIsUsingDefaultSettings.mockReturnValue(false);
    const sampleVerse = createVerse(11, 11);
    vi.mocked(verseFetcher)
      .mockResolvedValueOnce([sampleVerse])
      .mockRejectedValueOnce(new Error('revalidate fail'));

    const { result } = renderHook(() => useDedupedFetchVerse(createParams(10)), { wrapper });
    await waitFor(() => expect(result.current.verse).toEqual(sampleVerse));

    await act(async () => {
      await result.current.mutate();
    });
    await waitFor(() => expect(result.current.error?.message).toBe('revalidate fail'));
    expect(result.current.verse).toEqual(sampleVerse);
  });

  it('falls back to initialData on page 1 with default settings even if revalidation fails', async () => {
    mockUseIsUsingDefaultSettings.mockReturnValue(true);
    vi.mocked(verseFetcher).mockRejectedValueOnce(new Error('fail'));

    const { result } = renderHook(() => useDedupedFetchVerse(createParams(0)), { wrapper });
    expect(verseFetcher).not.toHaveBeenCalled();
    expect(result.current.verse).toEqual(createVerse(1, 1));

    await act(async () => {
      await result.current.mutate();
    });

    await waitFor(() => expect(result.current.error?.message).toBe('fail'));
    expect(result.current.verse).toEqual(createVerse(1, 1));
  });
});
