import { describe, expect, it } from 'vitest';

import { formatChapterJuzLabel, getChapterJuzNumbers } from './juz';

describe('chapter Juz helpers', () => {
  it('returns single Juz number for Surah Al-Mulk (67)', () => {
    expect(getChapterJuzNumbers('67')).toEqual([29]);
    expect(formatChapterJuzLabel('67', 'en')).toBe('29');
  });

  it('returns sorted Juz range for Surah Al-Baqarah (2)', () => {
    expect(getChapterJuzNumbers(2)).toEqual([1, 2, 3]);
    expect(formatChapterJuzLabel(2, 'en')).toBe('1–3');
  });

  it('localizes digits for RTL locales like Persian', () => {
    expect(formatChapterJuzLabel('67', 'fa')).toBe('۲۹');
    expect(formatChapterJuzLabel('2', 'fa')).toBe('۱–۳');
  });

  it('returns empty array / null for invalid chapter IDs', () => {
    expect(getChapterJuzNumbers('999')).toEqual([]);
    expect(formatChapterJuzLabel('999', 'en')).toBeNull();
  });
});
