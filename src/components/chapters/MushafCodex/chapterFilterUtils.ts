import { CodexSortOrder, RevelationFilter } from './types';

import { toLocalizedNumber } from '@/utils/locale';
import Chapter from 'types/Chapter';

const DIACRITICS_REGEX = /[\u0300-\u036f]/g;
const SEPARATORS_REGEX = /[-_']/g;
const WHITESPACE_REGEX = /\s+/g;

export interface SearchableChapter {
  chapter: Chapter;
  idNum: number;
  idStr: string;
  transliteratedNorm: string;
  transliteratedCompact: string;
  translatedNorm: string;
  translatedCompact: string;
  simpleNorm: string;
  complexNorm: string;
  slugNorm: string;
  arabicName: string;
  revelationPlace: string;
}

export interface RevelationPlaceCounts {
  allCount: number;
  makkiCount: number;
  madaniCount: number;
}

export interface ChapterFilterOptions {
  searchQuery: string;
  revelationFilter: RevelationFilter;
  sortOrder: CodexSortOrder;
  lang: string;
}

/**
 * Normalize text for case-insensitive, diacritic-insensitive, and separator-insensitive search.
 *
 * @param {string} text - Raw text to normalize.
 * @returns {string} Normalized lowercase text with diacritics stripped and separators collapsed.
 */
export const normalizeSearchText = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITICS_REGEX, '')
    .replace(SEPARATORS_REGEX, ' ')
    .replace(WHITESPACE_REGEX, ' ')
    .trim();

/**
 * Pre-index chapters with normalized search fields to avoid repeated string normalization.
 *
 * @param {Chapter[]} chapters - List of chapters to index.
 * @returns {SearchableChapter[]} Pre-indexed searchable chapter entries.
 */
export const buildSearchableChapters = (chapters: Chapter[]): SearchableChapter[] =>
  chapters.map((chapter) => {
    const transliterated = normalizeSearchText(chapter.transliteratedName || '');
    const translated = normalizeSearchText(
      typeof chapter.translatedName === 'string' ? chapter.translatedName : '',
    );
    return {
      chapter,
      idNum: Number(chapter.id),
      idStr: chapter.id !== undefined ? String(chapter.id) : '',
      transliteratedNorm: transliterated,
      transliteratedCompact: transliterated.replace(WHITESPACE_REGEX, ''),
      translatedNorm: translated,
      translatedCompact: translated.replace(WHITESPACE_REGEX, ''),
      simpleNorm: chapter.nameSimple ? normalizeSearchText(chapter.nameSimple) : '',
      complexNorm: chapter.nameComplex ? normalizeSearchText(chapter.nameComplex) : '',
      slugNorm: chapter.slug ? normalizeSearchText(chapter.slug) : '',
      arabicName: chapter.nameArabic || '',
      revelationPlace: chapter.revelationPlace,
    };
  });

/**
 * Count total, Makki, and Madani chapters in a single pass.
 *
 * @param {Chapter[]} chapters - List of chapters to count.
 * @returns {RevelationPlaceCounts} Aggregate counts by revelation place.
 */
export const countByRevelationPlace = (chapters: Chapter[]): RevelationPlaceCounts => {
  let makkiCount = 0;
  let madaniCount = 0;

  for (let i = 0; i < chapters.length; i += 1) {
    if (chapters[i].revelationPlace === RevelationFilter.Makki) {
      makkiCount += 1;
    } else if (chapters[i].revelationPlace === RevelationFilter.Madani) {
      madaniCount += 1;
    }
  }

  return {
    allCount: chapters.length,
    makkiCount,
    madaniCount,
  };
};

const isChapterMatch = (
  item: SearchableChapter,
  query: string,
  normalizedQuery: string,
  compactQuery: string,
  lang: string,
): boolean => {
  const localizedId = toLocalizedNumber(item.idNum, lang);
  if (localizedId.includes(query) || item.idStr.includes(query)) {
    return true;
  }
  if (item.arabicName.includes(query)) {
    return true;
  }
  if (!normalizedQuery) {
    return false;
  }
  if (
    item.transliteratedNorm.includes(normalizedQuery) ||
    (compactQuery.length > 0 && item.transliteratedCompact.includes(compactQuery)) ||
    item.translatedNorm.includes(normalizedQuery) ||
    (compactQuery.length > 0 && item.translatedCompact.includes(compactQuery))
  ) {
    return true;
  }
  return (
    item.simpleNorm.includes(normalizedQuery) ||
    item.complexNorm.includes(normalizedQuery) ||
    item.slugNorm.includes(normalizedQuery)
  );
};

/**
 * Filter pre-indexed chapters by revelation place and search query, then sort by chapter ID.
 *
 * @param {SearchableChapter[]} searchableChapters - Pre-indexed chapter entries.
 * @param {ChapterFilterOptions} options - Active search, revelation filter, sort order, and locale.
 * @returns {Chapter[]} Filtered and sorted chapters.
 */
export const filterAndSortChapters = (
  searchableChapters: SearchableChapter[],
  options: ChapterFilterOptions,
): Chapter[] => {
  const { searchQuery, revelationFilter, sortOrder, lang } = options;
  const query = searchQuery.trim();
  const hasQuery = query.length > 0;
  const normalizedQuery = hasQuery ? normalizeSearchText(query) : '';
  const compactQuery = hasQuery ? normalizedQuery.replace(WHITESPACE_REGEX, '') : '';

  const matched = searchableChapters
    .filter((item) => {
      if (revelationFilter !== RevelationFilter.All && item.revelationPlace !== revelationFilter) {
        return false;
      }
      if (hasQuery && !isChapterMatch(item, query, normalizedQuery, compactQuery, lang)) {
        return false;
      }
      return true;
    })
    .map((item) => item.chapter);

  if (sortOrder === CodexSortOrder.DESC) {
    return matched.slice().sort((a, b) => Number(b.id) - Number(a.id));
  }
  return matched.slice().sort((a, b) => Number(a.id) - Number(b.id));
};
