/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useLivingAyah, {
  FALLBACK_AYAH_ARABIC,
  FALLBACK_AYAH_CHAPTER,
  FALLBACK_AYAH_KEY,
  FALLBACK_AYAH_VERSE,
} from './useLivingAyah';

import useVerseAndTranslation from '@/hooks/useVerseAndTranslation';
import { QuranFont } from '@/types/QuranReader';
import getCurrentDayAyah from '@/utils/quranInYearCalendar';
import DataContext from 'src/contexts/DataContext';
import ChaptersData from 'types/ChaptersData';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ lang: 'en', t: (key: string) => key }),
}));

vi.mock('@/hooks/useVerseAndTranslation', () => ({ default: vi.fn() }));
vi.mock('@/utils/quranInYearCalendar', () => ({ default: vi.fn() }));

const CHAPTERS = {
  '94': { id: 94, transliteratedName: 'Ash-Sharh', slug: 'ash-sharh', versesCount: 8 },
} as unknown as ChaptersData;

const mockVerseResult = (data: unknown, error?: Error) =>
  vi.mocked(useVerseAndTranslation).mockReturnValue({
    data: data as any,
    error,
    mutate: vi.fn(),
    translations: [860],
    translationFontScale: 3,
    quranTextFontScale: 3,
    quranFont: QuranFont.QPCHafs,
  });

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(DataContext.Provider, { value: CHAPTERS }, children);

describe('useLivingAyah', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentDayAyah).mockReturnValue({ chapter: 94, verse: 6 });
  });

  it('requests QPC Hafs font and 1 translation for the current day ayah', () => {
    mockVerseResult(undefined);

    const { result } = renderHook(() => useLivingAyah(), { wrapper });

    expect(useVerseAndTranslation).toHaveBeenCalledWith({
      chapter: 94,
      from: 6,
      to: 6,
      quranFont: QuranFont.QPCHafs,
      translationsLimit: 1,
    });
    expect(result.current.isLoading).toBe(true);
    expect(result.current.isFallback).toBe(false);
  });

  it('returns curated 94:6 fallback when getCurrentDayAyah returns null', () => {
    vi.mocked(getCurrentDayAyah).mockReturnValue(null);
    mockVerseResult(undefined);

    const { result } = renderHook(() => useLivingAyah(), { wrapper });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFallback).toBe(true);
    expect(result.current.chapter).toBe(FALLBACK_AYAH_CHAPTER);
    expect(result.current.verse).toBe(FALLBACK_AYAH_VERSE);
    expect(result.current.verseKey).toBe(FALLBACK_AYAH_KEY);
    expect(result.current.arabicText).toBe(FALLBACK_AYAH_ARABIC);
    expect(result.current.surahName).toBe('Ash-Sharh');
  });

  it('returns curated 94:6 fallback when API resolves with empty verses array', () => {
    mockVerseResult({ verses: [] });

    const { result } = renderHook(() => useLivingAyah(), { wrapper });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFallback).toBe(true);
    expect(result.current.verseKey).toBe(FALLBACK_AYAH_KEY);
  });
});
