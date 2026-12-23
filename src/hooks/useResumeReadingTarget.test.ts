/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { renderHook, waitFor } from '@testing-library/react';
import { useSelector } from 'react-redux';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useResumeReadingTarget from './useResumeReadingTarget';

import DataContext from '@/contexts/DataContext';
import useGetRecentlyReadVerseKeys from '@/hooks/auth/useGetRecentlyReadVerseKeys';
import useGlobalReadingBookmark from '@/hooks/auth/useGlobalReadingBookmark';
import useMappedBookmark from '@/hooks/useMappedBookmark';
import { selectGuestReadingBookmark } from '@/redux/slices/guestBookmark';
import { selectLastReadVerseKey } from '@/redux/slices/QuranReader/readingTracker';
import { selectQuranReaderStyles } from '@/redux/slices/QuranReader/styles';
import { selectUserState } from '@/redux/slices/session';
import BookmarkType from '@/types/BookmarkType';
import { Mushaf, MushafLines, QuranFont } from '@/types/QuranReader';
import { GuestReadingBookmark } from '@/utils/bookmark';
import { getPageFirstVerseKey } from '@/utils/verse';
import ChaptersData from 'types/ChaptersData';

vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
}));

vi.mock('@/hooks/auth/useGetRecentlyReadVerseKeys', () => ({
  default: vi.fn(),
}));

vi.mock('@/hooks/auth/useGlobalReadingBookmark', () => ({
  default: vi.fn(),
}));

vi.mock('@/hooks/useMappedBookmark', () => ({
  default: vi.fn(),
}));

vi.mock('@/utils/verse', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utils/verse')>();
  return {
    ...actual,
    getPageFirstVerseKey: vi.fn(),
  };
});

const MOCK_CHAPTERS = {
  '1': { id: 1, slug: 'al-fatihah', transliteratedName: 'Al-Fatihah' },
  '2': { id: 2, slug: 'al-baqarah', transliteratedName: 'Al-Baqarah' },
  '18': { id: 18, slug: 'al-kahf', transliteratedName: 'Al-Kahf' },
  '36': { id: 36, slug: 'ya-sin', transliteratedName: 'Ya-Sin' },
} as unknown as ChaptersData;

const createWrapper =
  (chaptersData: ChaptersData | undefined = MOCK_CHAPTERS) =>
  ({ children }: { children: React.ReactNode }) =>
    React.createElement(
      SWRConfig,
      { value: { provider: () => new Map(), dedupingInterval: 0 } },
      React.createElement(DataContext.Provider, { value: chaptersData as ChaptersData }, children),
    );

interface MockStateOptions {
  isGuest?: boolean;
  guestBookmark?: GuestReadingBookmark | null;
  lastReadVerseKey?: string | null;
}

const setupSelectorMocks = ({
  isGuest = true,
  guestBookmark = null,
  lastReadVerseKey = null,
}: MockStateOptions = {}) => {
  vi.mocked(useSelector).mockImplementation((selector) => {
    if (selector === selectUserState) {
      return { isGuest };
    }
    if (selector === selectQuranReaderStyles) {
      return { quranFont: QuranFont.QPCHafs, mushafLines: MushafLines.FifteenLines };
    }
    if (selector === selectGuestReadingBookmark) {
      return guestBookmark;
    }
    if (selector === selectLastReadVerseKey) {
      return { verseKey: lastReadVerseKey };
    }
    return null;
  });
};

describe('useResumeReadingTarget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupSelectorMocks();
    vi.mocked(useGlobalReadingBookmark).mockReturnValue({
      readingBookmark: null,
      mutate: vi.fn(),
      isLoading: false,
      error: undefined,
    });
    vi.mocked(useGetRecentlyReadVerseKeys).mockReturnValue({
      recentlyReadVerseKeys: [],
      isLoading: false,
    });
    vi.mocked(useMappedBookmark).mockReturnValue({
      bookmarkMushafId: Mushaf.QCFV1,
      currentMushafId: Mushaf.QCFV1,
      needsMapping: false,
      effectivePageNumber: null,
      effectiveAyahVerseKey: null,
      isLoading: false,
      mappedPageData: null,
      mappedVerseData: null,
    });
  });

  it('defaults to Al-Fatihah with isContinueReading=false when no bookmark or history exists', () => {
    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    expect(result.current).toEqual({
      href: '/al-fatihah?startingVerse=1',
      surahNumber: 1,
      surahName: 'Al-Fatihah',
      verseNumber: undefined,
      pageNumber: undefined,
      isContinueReading: false,
    });
  });

  it('prioritizes guest ayah reading bookmark over recent sessions and Redux lastReadVerse', () => {
    const guestBookmark: GuestReadingBookmark = {
      key: 2,
      type: BookmarkType.Ayah,
      verseNumber: 142,
      mushafId: Mushaf.QCFV1,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    setupSelectorMocks({ isGuest: true, guestBookmark, lastReadVerseKey: '36:12' });
    vi.mocked(useGetRecentlyReadVerseKeys).mockReturnValue({
      recentlyReadVerseKeys: [{ surah: '18', ayah: '10' }],
      isLoading: false,
    });
    vi.mocked(useMappedBookmark).mockReturnValue({
      bookmarkMushafId: Mushaf.QCFV1,
      currentMushafId: Mushaf.QCFV1,
      needsMapping: false,
      effectivePageNumber: null,
      effectiveAyahVerseKey: { surahNumber: 2, verseNumber: 142 },
      isLoading: false,
      mappedPageData: null,
      mappedVerseData: null,
    });

    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    expect(result.current).toEqual({
      href: '/al-baqarah?startingVerse=142',
      surahNumber: 2,
      surahName: 'Al-Baqarah',
      verseNumber: 142,
      pageNumber: undefined,
      isContinueReading: true,
    });
  });

  it('resolves page bookmarks to /page/{pageNumber} and fetches first verse metadata', async () => {
    const pageBookmark: GuestReadingBookmark = {
      key: 293,
      type: BookmarkType.Page,
      mushafId: Mushaf.QCFV1,
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    setupSelectorMocks({ isGuest: true, guestBookmark: pageBookmark });
    vi.mocked(useMappedBookmark).mockReturnValue({
      bookmarkMushafId: Mushaf.QCFV1,
      currentMushafId: Mushaf.QCFV1,
      needsMapping: false,
      effectivePageNumber: 293,
      effectiveAyahVerseKey: null,
      isLoading: false,
      mappedPageData: null,
      mappedVerseData: null,
    });
    vi.mocked(getPageFirstVerseKey).mockResolvedValue({ surahNumber: 18, verseNumber: 1 });

    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.surahNumber).toBe(18);
    });

    expect(result.current).toEqual({
      href: '/page/293',
      surahNumber: 18,
      surahName: 'Al-Kahf',
      verseNumber: 1,
      pageNumber: 293,
      isContinueReading: true,
    });
  });

  it('uses authenticated user reading bookmark when isGuest is false', () => {
    setupSelectorMocks({ isGuest: false, guestBookmark: null });
    vi.mocked(useGlobalReadingBookmark).mockReturnValue({
      readingBookmark: {
        id: 'bk-1',
        key: 36,
        type: BookmarkType.Ayah,
        verseNumber: 58,
      },
      mutate: vi.fn(),
      isLoading: false,
      error: undefined,
    });
    vi.mocked(useMappedBookmark).mockReturnValue({
      bookmarkMushafId: Mushaf.QCFV1,
      currentMushafId: Mushaf.QCFV1,
      needsMapping: false,
      effectivePageNumber: null,
      effectiveAyahVerseKey: { surahNumber: 36, verseNumber: 58 },
      isLoading: false,
      mappedPageData: null,
      mappedVerseData: null,
    });

    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    expect(result.current).toEqual({
      href: '/ya-sin?startingVerse=58',
      surahNumber: 36,
      surahName: 'Ya-Sin',
      verseNumber: 58,
      pageNumber: undefined,
      isContinueReading: true,
    });
  });

  it('falls back to most recent reading session when no reading bookmark exists', () => {
    setupSelectorMocks({ lastReadVerseKey: '36:1' });
    vi.mocked(useGetRecentlyReadVerseKeys).mockReturnValue({
      recentlyReadVerseKeys: [{ surah: '18', ayah: '10' }],
      isLoading: false,
    });

    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    expect(result.current).toEqual({
      href: '/al-kahf?startingVerse=10',
      surahNumber: 18,
      surahName: 'Al-Kahf',
      verseNumber: 10,
      pageNumber: undefined,
      isContinueReading: true,
    });
  });

  it('falls back to Redux lastReadVerse when neither bookmark nor recent session exists', () => {
    setupSelectorMocks({ lastReadVerseKey: '2:255' });

    const { result } = renderHook(() => useResumeReadingTarget(), { wrapper: createWrapper() });

    expect(result.current).toEqual({
      href: '/al-baqarah?startingVerse=255',
      surahNumber: 2,
      surahName: 'Al-Baqarah',
      verseNumber: 255,
      pageNumber: undefined,
      isContinueReading: true,
    });
  });
});
