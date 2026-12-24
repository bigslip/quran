import { describe, expect, it } from 'vitest';

import {
  buildSearchableChapters,
  countByRevelationPlace,
  filterAndSortChapters,
  normalizeSearchText,
} from './chapterFilterUtils';
import { CodexSortOrder, RevelationFilter } from './types';

import Chapter from 'types/Chapter';

const makeChapter = (overrides: Partial<Chapter> & Pick<Chapter, 'id'>): Chapter => ({
  revelationOrder: 1,
  revelationPlace: 'makkah',
  nameComplex: 'Al-Fātihah',
  nameSimple: 'Al-Fatihah',
  transliteratedName: 'Al-Fatihah',
  nameArabic: 'الفاتحة',
  versesCount: 7,
  translatedName: 'The Opener',
  pages: [1, 1],
  bismillahPre: false,
  defaultSlug: 'al-fatihah',
  slug: 'al-fatihah',
  ...overrides,
});

const SAMPLE_CHAPTERS: Chapter[] = [
  makeChapter({ id: 1 }),
  makeChapter({
    id: 2,
    revelationOrder: 87,
    revelationPlace: 'madinah',
    nameComplex: 'Al-Baqarah',
    nameSimple: 'Al-Baqarah',
    transliteratedName: 'Al-Baqarah',
    nameArabic: 'البقرة',
    versesCount: 286,
    translatedName: 'The Cow',
    defaultSlug: 'al-baqarah',
    slug: 'al-baqarah',
  }),
  makeChapter({
    id: 18,
    revelationOrder: 69,
    nameComplex: 'Al-Kahf',
    nameSimple: 'Al-Kahf',
    transliteratedName: 'Al-Kahf',
    nameArabic: 'الكهف',
    versesCount: 110,
    translatedName: 'The Cave',
    defaultSlug: 'al-kahf',
    slug: 'al-kahf',
  }),
  makeChapter({
    id: 114,
    revelationOrder: 21,
    nameComplex: 'An-Nās',
    nameSimple: 'An-Nas',
    transliteratedName: 'An-Nas',
    nameArabic: 'الناس',
    versesCount: 6,
    translatedName: 'Mankind',
    defaultSlug: 'an-nas',
    slug: 'an-nas',
  }),
];

const searchable = buildSearchableChapters(SAMPLE_CHAPTERS);

const runFilter = (
  searchQuery: string,
  revelationFilter = RevelationFilter.All,
  sortOrder = CodexSortOrder.ASC,
  lang = 'en',
): Array<number | string | undefined> =>
  filterAndSortChapters(searchable, { searchQuery, revelationFilter, sortOrder, lang }).map(
    (chapter) => chapter.id,
  );

describe('normalizeSearchText', () => {
  it('lowercases, strips diacritics, replaces separators, and collapses whitespace', () => {
    expect(normalizeSearchText("  Al-Fātihah_'s   Name  ")).toBe('al fatihah s name');
    expect(normalizeSearchText('An-Nās')).toBe('an nas');
  });
});

describe('countByRevelationPlace', () => {
  it('counts total, Makki, and Madani chapters in one pass', () => {
    expect(countByRevelationPlace(SAMPLE_CHAPTERS)).toEqual({
      allCount: 4,
      makkiCount: 3,
      madaniCount: 1,
    });
    expect(countByRevelationPlace([])).toEqual({
      allCount: 0,
      makkiCount: 0,
      madaniCount: 0,
    });
  });
});

describe('filterAndSortChapters search matching', () => {
  it('matches exact and prefix ASCII numeric queries', () => {
    expect(runFilter('18')).toEqual([18]);
    expect(runFilter('1')).toEqual([1, 18, 114]);
  });

  it('matches localized Persian and Arabic numeral queries', () => {
    expect(runFilter('۱۸', RevelationFilter.All, CodexSortOrder.ASC, 'fa')).toEqual([18]);
    expect(runFilter('١١٤', RevelationFilter.All, CodexSortOrder.ASC, 'ar')).toEqual([114]);
  });

  it('matches transliterated, compact, translated, and diacritic-insensitive queries', () => {
    expect(runFilter('alkahf')).toEqual([18]);
    expect(runFilter('the cow')).toEqual([2]);
    expect(runFilter('Fātihah')).toEqual([1]);
    expect(runFilter('an nas')).toEqual([114]);
  });

  it('matches Arabic chapter names and rejects punctuation-only or unmatched queries', () => {
    expect(runFilter('الكهف', RevelationFilter.All, CodexSortOrder.ASC, 'ar')).toEqual([18]);
    expect(runFilter('---')).toEqual([]);
    expect(runFilter('nonexistent')).toEqual([]);
  });
});

describe('filterAndSortChapters filtering and sorting', () => {
  it('filters by Makki and Madani revelation places', () => {
    expect(runFilter('', RevelationFilter.Makki)).toEqual([1, 18, 114]);
    expect(runFilter('', RevelationFilter.Madani)).toEqual([2]);
  });

  it('sorts ascending and descending by chapter ID without mutating input', () => {
    const unsorted = buildSearchableChapters([
      SAMPLE_CHAPTERS[2],
      SAMPLE_CHAPTERS[0],
      SAMPLE_CHAPTERS[3],
      SAMPLE_CHAPTERS[1],
    ]);

    const asc = filterAndSortChapters(unsorted, {
      searchQuery: '',
      revelationFilter: RevelationFilter.All,
      sortOrder: CodexSortOrder.ASC,
      lang: 'en',
    });
    const desc = filterAndSortChapters(unsorted, {
      searchQuery: '',
      revelationFilter: RevelationFilter.All,
      sortOrder: CodexSortOrder.DESC,
      lang: 'en',
    });

    expect(asc.map((c) => c.id)).toEqual([1, 2, 18, 114]);
    expect(desc.map((c) => c.id)).toEqual([114, 18, 2, 1]);
    expect(unsorted.map((item) => item.idNum)).toEqual([18, 1, 114, 2]);
  });
});
