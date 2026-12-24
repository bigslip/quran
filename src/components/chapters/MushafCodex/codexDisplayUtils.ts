import React, { useCallback } from 'react';

import useTranslation from 'next-translate/useTranslation';

import { logButtonClick } from '@/utils/eventLogger';
import { toLocalizedNumber } from '@/utils/locale';
import Chapter from 'types/Chapter';

export const META_SEPARATOR = ' · ';

export const getDistinctTranslatedName = (
  transliteratedName: string,
  translatedName?: unknown,
): string | null => {
  if (typeof translatedName !== 'string') {
    return null;
  }
  const trimmedTranslated = translatedName.trim();
  const trimmedTransliterated = transliteratedName.trim();
  if (
    !trimmedTranslated ||
    trimmedTranslated.toLowerCase() === trimmedTransliterated.toLowerCase()
  ) {
    return null;
  }
  return trimmedTranslated;
};

export const getRevelationPlaceLabel = (
  revelationPlace: string,
  t: (key: string, query?: null, options?: { default?: string }) => string,
): string =>
  revelationPlace === 'makkah'
    ? t('common:makkah-short', null, { default: 'Makki' })
    : t('common:madinah-short', null, { default: 'Madani' });

export const isModifiedClick = (e: React.MouseEvent): boolean =>
  e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

export interface CodexChapterDisplay {
  chapterId: string | number;
  chapterTarget: string | number;
  localizedNumber: string;
  localizedAyahCount: string;
  translatedName: string | null;
  revelationPlaceLabel: string;
  ayahsLabel: string;
  handleClick: (e: React.MouseEvent) => void;
}

export const useCodexChapterDisplay = (
  chapter: Chapter,
  orderNumber?: number,
  onChapterClick?: (chapterId: string | number) => void,
): CodexChapterDisplay => {
  const { t, lang } = useTranslation('common');
  const chapterId = chapter.id ?? '';
  const chapterTarget = chapter.slug || chapterId;
  const displayNumber = orderNumber ?? Number(chapterId);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (onChapterClick) {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        onChapterClick(chapterId);
        return;
      }
      logButtonClick(`homepage_surah_card_${chapterId}`);
    },
    [chapterId, onChapterClick],
  );

  return {
    chapterId,
    chapterTarget,
    localizedNumber: toLocalizedNumber(displayNumber, lang),
    localizedAyahCount: toLocalizedNumber(chapter.versesCount, lang),
    translatedName: getDistinctTranslatedName(
      chapter.transliteratedName || '',
      chapter.translatedName,
    ),
    revelationPlaceLabel: getRevelationPlaceLabel(chapter.revelationPlace, t),
    ayahsLabel: t('common:ayahs', null, { default: 'Ayahs' }),
    handleClick,
  };
};
