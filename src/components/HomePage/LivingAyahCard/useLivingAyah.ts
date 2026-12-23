import { useContext, useMemo } from 'react';

import useTranslation from 'next-translate/useTranslation';

import useVerseAndTranslation from '@/hooks/useVerseAndTranslation';
import { QuranFont } from '@/types/QuranReader';
import { getChapterData } from '@/utils/chapter';
import { Direction, getDir, getLanguageDirectionById } from '@/utils/locale';
import { getChapterWithStartingVerseUrl } from '@/utils/navigation';
import getPlainTranslationText from '@/utils/plainTranslationText';
import getCurrentDayAyah from '@/utils/quranInYearCalendar';
import { stripHtml } from '@/utils/string';
import { makeVerseKey } from '@/utils/verse';
import DataContext from 'src/contexts/DataContext';
import ChaptersData from 'types/ChaptersData';
import Verse from 'types/Verse';
import { CharType } from 'types/Word';

export const FALLBACK_AYAH_CHAPTER = 94;
export const FALLBACK_AYAH_VERSE = 6;
export const FALLBACK_AYAH_KEY = '94:6';
export const FALLBACK_AYAH_ARABIC = 'إِنَّ مَعَ الْعُسْرِ يُسْرًا';

export interface LivingAyahData {
  chapter: number;
  verse: number;
  verseKey: string;
  arabicText: string;
  translationText: string;
  translationDirection: string;
  surahName: string;
  href: string;
  isLoading: boolean;
  isFallback: boolean;
}

const extractArabicVerseText = (verse?: Verse): string => {
  if (!verse) {
    return '';
  }
  const nonEndWords = (verse.words ?? []).filter((word) => word.charTypeName !== CharType.End);
  if (nonEndWords.length > 0) {
    const joined = nonEndWords
      .map((word) => word.qpcUthmaniHafs || word.textUthmani || word.text || '')
      .filter(Boolean)
      .join(' ')
      .trim();
    if (joined) {
      return joined;
    }
  }
  return verse.textUthmani?.trim() ?? '';
};

const cleanTranslationText = (rawText?: string): string => {
  if (!rawText) {
    return '';
  }
  return stripHtml(getPlainTranslationText(rawText)).replace(/\s+/g, ' ').trim();
};

const buildFallbackAyah = (
  chaptersData: ChaptersData | undefined,
  lang: string,
  fallbackSurahName: string,
  fallbackTranslation: string,
): LivingAyahData => {
  const chapterData = getChapterData(chaptersData, String(FALLBACK_AYAH_CHAPTER));
  return {
    chapter: FALLBACK_AYAH_CHAPTER,
    verse: FALLBACK_AYAH_VERSE,
    verseKey: FALLBACK_AYAH_KEY,
    arabicText: FALLBACK_AYAH_ARABIC,
    translationText: fallbackTranslation,
    translationDirection: getDir(lang),
    surahName: chapterData?.transliteratedName || fallbackSurahName,
    href: getChapterWithStartingVerseUrl(FALLBACK_AYAH_KEY, chapterData?.slug),
    isLoading: false,
    isFallback: true,
  };
};

const buildLiveAyah = (
  liveVerse: Verse,
  arabicText: string,
  todayAyah: { chapter: number; verse: number },
  chaptersData: ChaptersData | undefined,
): LivingAyahData => {
  const chapter = Number(liveVerse.chapterId ?? todayAyah.chapter);
  const verse = liveVerse.verseNumber ?? todayAyah.verse;
  const verseKey = liveVerse.verseKey || makeVerseKey(chapter, verse);
  const chapterData = getChapterData(chaptersData, String(chapter));
  const firstTranslation = liveVerse.translations?.[0];

  return {
    chapter,
    verse,
    verseKey,
    arabicText,
    translationText: cleanTranslationText(firstTranslation?.text),
    translationDirection: firstTranslation?.languageId
      ? getLanguageDirectionById(firstTranslation.languageId)
      : Direction.LTR,
    surahName: chapterData?.transliteratedName ?? '',
    href: getChapterWithStartingVerseUrl(verseKey, chapterData?.slug),
    isLoading: false,
    isFallback: false,
  };
};

/**
 * Resolves today's curated Ayah with QPC Hafs Arabic script, single translation,
 * chapter metadata, and an offline-resilient curated fallback (94:6).
 *
 * @param {ChaptersData} [chaptersDataOverride] Optional chapters map override.
 * @returns {LivingAyahData} Resolved verse payload and loading/fallback flags.
 */
const useLivingAyah = (chaptersDataOverride?: ChaptersData): LivingAyahData => {
  const { t, lang } = useTranslation('home');
  const contextChaptersData = useContext(DataContext);
  const chaptersData = chaptersDataOverride ?? contextChaptersData;
  const todayAyah = useMemo(() => getCurrentDayAyah(), []);

  const { data, error } = useVerseAndTranslation({
    chapter: todayAyah?.chapter ?? FALLBACK_AYAH_CHAPTER,
    from: todayAyah?.verse ?? 0,
    to: todayAyah?.verse ?? 0,
    quranFont: QuranFont.QPCHafs,
    translationsLimit: 1,
  });

  const fallbackSurahName = t('hero.fallback-surah-name', null, { default: 'Ash-Sharh' });
  const fallbackTranslation = t('hero.fallback-translation', null, {
    default: 'Indeed, with hardship comes ease.',
  });

  return useMemo(() => {
    const fallback = buildFallbackAyah(chaptersData, lang, fallbackSurahName, fallbackTranslation);
    if (!todayAyah || error) {
      return fallback;
    }
    if (!data) {
      return { ...fallback, isLoading: true, isFallback: false };
    }
    const liveVerse = data.verses?.[0];
    const arabicText = extractArabicVerseText(liveVerse);
    if (!liveVerse || !arabicText) {
      return fallback;
    }
    return buildLiveAyah(liveVerse, arabicText, todayAyah, chaptersData);
  }, [chaptersData, data, error, fallbackSurahName, fallbackTranslation, lang, todayAyah]);
};

export default useLivingAyah;
