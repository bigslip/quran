import { EffectiveVerseKey } from '@/hooks/useMappedBookmark';
import Bookmark from '@/types/Bookmark';
import BookmarkType from '@/types/BookmarkType';
import { Mushaf } from '@/types/QuranReader';
import { GuestReadingBookmark } from '@/utils/bookmark';
import { getChapterData } from '@/utils/chapter';
import { getChapterWithStartingVerseUrl, getPageNavigationUrl } from '@/utils/navigation';
import { getVerseAndChapterNumbersFromKey } from '@/utils/verse';
import ChaptersData from 'types/ChaptersData';

export interface ResumeReadingTarget {
  href: string;
  surahNumber: number;
  surahName: string;
  verseNumber?: number;
  pageNumber?: number;
  isContinueReading: boolean;
}

export interface PageFirstVerse {
  surahNumber: number;
  verseNumber: number;
}

export interface ResolveTargetParams {
  effectiveBookmark: GuestReadingBookmark | null;
  effectiveAyahVerseKey: EffectiveVerseKey | null;
  effectivePageNumber: number | null;
  firstVerseOfStoredPage: PageFirstVerse | null | undefined;
  recentSession: { surah: string; ayah: string } | undefined;
  reduxLastReadVerseKey: string | null | undefined;
  chaptersData: ChaptersData | undefined;
}

export const toEffectiveBookmark = (
  isGuest: boolean,
  guestBookmark: GuestReadingBookmark | null,
  readingBookmarkData: Bookmark | null,
  mushafId: Mushaf,
): GuestReadingBookmark | null => {
  if (isGuest) {
    return guestBookmark;
  }
  if (!readingBookmarkData) {
    return null;
  }
  return {
    key: readingBookmarkData.key,
    type: readingBookmarkData.type,
    verseNumber: readingBookmarkData.verseNumber,
    mushafId,
    createdAt:
      'createdAt' in readingBookmarkData && typeof readingBookmarkData.createdAt === 'string'
        ? readingBookmarkData.createdAt
        : new Date().toISOString(),
  };
};

const buildChapterTarget = (
  surahNumber: number,
  verseNumber: number | undefined,
  chaptersData: ChaptersData | undefined,
  isContinueReading: boolean,
  pageNumber?: number,
): ResumeReadingTarget => {
  const chapterData = getChapterData(chaptersData, String(surahNumber));
  const fallbackSlug = surahNumber === 1 ? 'al-fatihah' : undefined;
  const href = pageNumber
    ? getPageNavigationUrl(pageNumber)
    : getChapterWithStartingVerseUrl(
        `${surahNumber}:${verseNumber ?? 1}`,
        chapterData?.slug || fallbackSlug,
      );

  return {
    href,
    surahNumber,
    surahName: chapterData?.transliteratedName ?? '',
    verseNumber,
    pageNumber,
    isContinueReading,
  };
};

export const resolveResumeTarget = ({
  effectiveBookmark,
  effectiveAyahVerseKey,
  effectivePageNumber,
  firstVerseOfStoredPage,
  recentSession,
  reduxLastReadVerseKey,
  chaptersData,
}: ResolveTargetParams): ResumeReadingTarget => {
  if (effectiveBookmark?.type === BookmarkType.Page) {
    const surahNumber =
      firstVerseOfStoredPage?.surahNumber ?? (recentSession ? Number(recentSession.surah) : 1);
    return buildChapterTarget(
      surahNumber,
      firstVerseOfStoredPage?.verseNumber,
      chaptersData,
      true,
      effectivePageNumber ?? undefined,
    );
  }

  if (effectiveBookmark?.type === BookmarkType.Ayah) {
    const surahNumber = effectiveAyahVerseKey?.surahNumber ?? effectiveBookmark.key;
    const verseNumber = effectiveAyahVerseKey?.verseNumber ?? effectiveBookmark.verseNumber ?? 1;
    return buildChapterTarget(surahNumber, verseNumber, chaptersData, true);
  }

  if (recentSession) {
    return buildChapterTarget(
      Number(recentSession.surah),
      Number(recentSession.ayah),
      chaptersData,
      true,
    );
  }

  if (reduxLastReadVerseKey) {
    const [chapterId, verseId] = getVerseAndChapterNumbersFromKey(reduxLastReadVerseKey);
    return buildChapterTarget(Number(chapterId), Number(verseId), chaptersData, true);
  }

  return buildChapterTarget(1, undefined, chaptersData, false);
};
