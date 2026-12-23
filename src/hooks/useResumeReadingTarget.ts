import { useContext, useMemo } from 'react';

import { useSelector } from 'react-redux';
import useSWR from 'swr';

import DataContext from '@/contexts/DataContext';
import useGetRecentlyReadVerseKeys from '@/hooks/auth/useGetRecentlyReadVerseKeys';
import useGlobalReadingBookmark from '@/hooks/auth/useGlobalReadingBookmark';
import useMappedBookmark from '@/hooks/useMappedBookmark';
import { selectGuestReadingBookmark } from '@/redux/slices/guestBookmark';
import { selectLastReadVerseKey } from '@/redux/slices/QuranReader/readingTracker';
import { selectQuranReaderStyles } from '@/redux/slices/QuranReader/styles';
import { selectUserState } from '@/redux/slices/session';
import BookmarkType from '@/types/BookmarkType';
import { Mushaf } from '@/types/QuranReader';
import { getMushafId } from '@/utils/api';
import {
  PageFirstVerse,
  ResumeReadingTarget,
  resolveResumeTarget,
  toEffectiveBookmark,
} from '@/utils/resumeReadingTarget';
import { getPageFirstVerseKey } from '@/utils/verse';

export type { ResumeReadingTarget };

/**
 * Unifies reading bookmark (guest & authenticated, ayah & page with cross-mushaf mapping),
 * recent reading sessions, and Redux lastReadVerse into a single resume-reading target.
 *
 * @returns {ResumeReadingTarget} Resolved resume link, Surah/Ayah/Page metadata, and active flag.
 */
const useResumeReadingTarget = (): ResumeReadingTarget => {
  const chaptersData = useContext(DataContext);
  const userState = useSelector(selectUserState);
  const quranReaderStyles = useSelector(selectQuranReaderStyles);
  const guestReadingBookmark = useSelector(selectGuestReadingBookmark);
  const lastReadVerseFromRedux = useSelector(selectLastReadVerseKey);

  const isGuest = userState?.isGuest ?? true;
  const mushafId = getMushafId(quranReaderStyles?.quranFont, quranReaderStyles?.mushafLines)
    .mushaf as Mushaf;

  const { readingBookmark: readingBookmarkData } = useGlobalReadingBookmark(mushafId);
  const { recentlyReadVerseKeys } = useGetRecentlyReadVerseKeys(false);

  const effectiveBookmark = useMemo(
    () => toEffectiveBookmark(isGuest, guestReadingBookmark, readingBookmarkData, mushafId),
    [isGuest, guestReadingBookmark, readingBookmarkData, mushafId],
  );

  const {
    needsMapping: needsCrossMushafMapping,
    effectivePageNumber,
    effectiveAyahVerseKey,
    mappedPageData,
    bookmarkMushafId,
  } = useMappedBookmark({
    bookmark: effectiveBookmark,
    currentMushafId: mushafId,
    swrKeyPrefix: 'map-bookmark-home',
  });

  const isPageBookmark = effectiveBookmark?.type === BookmarkType.Page;
  const storedPageNumber = isPageBookmark ? effectiveBookmark?.key : undefined;
  const isMappingReady =
    !(isPageBookmark && storedPageNumber && needsCrossMushafMapping) || !!mappedPageData;

  const { data: firstVerseOfStoredPage } = useSWR<PageFirstVerse | null>(
    storedPageNumber && isMappingReady
      ? `first-verse-${storedPageNumber}-${bookmarkMushafId}`
      : null,
    async () => {
      if (mappedPageData?.firstVerseKey) {
        const [surah, verse] = mappedPageData.firstVerseKey.split(':');
        return { surahNumber: Number(surah), verseNumber: Number(verse) };
      }
      if (!storedPageNumber) return null;
      return getPageFirstVerseKey(storedPageNumber, bookmarkMushafId);
    },
  );

  return useMemo(
    () =>
      resolveResumeTarget({
        effectiveBookmark,
        effectiveAyahVerseKey,
        effectivePageNumber,
        firstVerseOfStoredPage,
        recentSession: recentlyReadVerseKeys?.[0],
        reduxLastReadVerseKey: lastReadVerseFromRedux?.verseKey,
        chaptersData,
      }),
    [
      effectiveBookmark,
      effectiveAyahVerseKey,
      effectivePageNumber,
      firstVerseOfStoredPage,
      recentlyReadVerseKeys,
      lastReadVerseFromRedux?.verseKey,
      chaptersData,
    ],
  );
};

export default useResumeReadingTarget;
