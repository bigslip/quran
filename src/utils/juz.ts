import { toLocalizedNumber } from './locale';

import juzToChapterMappings from '@/data/juz-to-chapter-mappings.json';

const chapterToJuzNumbersMap: Record<string, number[]> = {};

Object.entries(juzToChapterMappings as Record<string, string[]>).forEach(([juzKey, chapterIds]) => {
  const juzNumber = Number(juzKey);
  chapterIds.forEach((chapterId) => {
    if (!chapterToJuzNumbersMap[chapterId]) {
      chapterToJuzNumbersMap[chapterId] = [];
    }
    chapterToJuzNumbersMap[chapterId].push(juzNumber);
  });
});

/**
 * Get the sorted Juz numbers spanned by a chapter.
 *
 * @param {string | number} chapterId
 * @returns {number[]}
 */
export const getChapterJuzNumbers = (chapterId: string | number): number[] => {
  const normalizedId = String(Number(chapterId));
  return chapterToJuzNumbersMap[normalizedId] ?? [];
};

/**
 * Format a chapter's Juz label (e.g. "29" or "1–3") in the active locale.
 *
 * @param {string | number} chapterId
 * @param {string} lang
 * @returns {string | null}
 */
export const formatChapterJuzLabel = (chapterId: string | number, lang: string): string | null => {
  const juzNumbers = getChapterJuzNumbers(chapterId);
  if (juzNumbers.length === 0) return null;
  const first = toLocalizedNumber(juzNumbers[0], lang);
  if (juzNumbers.length === 1) return first;
  const last = toLocalizedNumber(juzNumbers[juzNumbers.length - 1], lang);
  return `${first}–${last}`;
};

/**
 * Get the juz number by the hiz number. One hizb is half a Juz.
 *
 * @param {number} hizb
 * @returns {number}
 */
export const getJuzNumberByHizb = (hizb: number): number => Math.ceil(hizb / 2);

/**
 * Whether the current juz is the first juz.
 *
 * @param {number} juzNumber
 * @returns {boolean}
 */
export const isFirstJuz = (juzNumber: number): boolean => juzNumber === 1;

/**
 * Whether the current juz is the last juz.
 *
 * @param {number} juzNumber
 * @returns {boolean}
 */
export const isLastJuz = (juzNumber: number): boolean => juzNumber === 30;

const TOTAL_QURAN_JUZ = 30;
const juzIdsCache: Record<string, Array<{ value: number; label: string }>> = {};

export const getJuzIds = (lang: string): Array<{ value: number; label: string }> => {
  if (!juzIdsCache[lang]) {
    const ids: Array<{ value: number; label: string }> = [];
    for (let juz = 1; juz <= TOTAL_QURAN_JUZ; juz += 1) {
      ids.push({
        value: juz,
        label: toLocalizedNumber(juz, lang),
      });
    }
    juzIdsCache[lang] = ids;
  }
  return juzIdsCache[lang];
};
