/* eslint-disable max-lines, react-func/max-lines-per-function */
import { beforeEach, describe, expect, it } from 'vitest';

import {
  _resetSearchIndexCache,
  handleNavigateQuery,
  handleSearchQuery,
  highlightText,
  MAX_SEARCH_PER_PAGE,
  MAX_SEARCH_QUERY_LENGTH,
  normalizeArabicText,
  normalizeLatinText,
  normalizeNumerals,
  normalizeQuery,
  removeArabicDiacritics,
} from './localSearchEngine';

import { SearchNavigationType } from '@/types/Search/SearchNavigationResult';

describe('Local Search Engine', () => {
  beforeEach(() => {
    _resetSearchIndexCache();
  });

  describe('Text Normalization Utilities', () => {
    it('normalizes Eastern Arabic and Persian numerals to ASCII digits', () => {
      expect(normalizeNumerals('۲:۲۵۵')).toBe('2:255');
      expect(normalizeNumerals('صفحة ٥٠')).toBe('صفحة 50');
      expect(normalizeNumerals('جزء ۲۹')).toBe('جزء 29');
    });

    it('removes Arabic diacritics and tatweel', () => {
      expect(removeArabicDiacritics('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ')).toBe(
        'الحمد لله رب العالمين',
      );
      expect(removeArabicDiacritics('بِـسْـمِ اللَّـهِ')).toBe('بسم الله');
    });

    it('normalizes Arabic and Persian characters for flexible search', () => {
      expect(normalizeArabicText('إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ')).toBe(
        'ایاک نعبد وایاک نستعین',
      );
      expect(normalizeArabicText('الفاتحة')).toBe('الفاتحه');
      expect(normalizeArabicText('المُلْك')).toBe('الملک');
    });

    it('normalizes Latin text removing extra punctuation and apostrophes', () => {
      expect(normalizeLatinText("Al-Fātiĥah's")).toBe('al fatihahs');
      expect(normalizeLatinText('Surah  Ali `Imran')).toBe('surah ali imran');
    });

    it('highlights matching text with <mark> tags', () => {
      const highlighted = highlightText(
        'In the name of Allah, the Entirely Merciful',
        'Allah Merciful',
      );
      expect(highlighted).toContain('<mark>Allah</mark>');
      expect(highlighted).toContain('<mark>Merciful</mark>');
    });
  });

  describe('highlightText XSS and tag safety', () => {
    it('escapes HTML entities even on empty, short, or unmatched queries', () => {
      const payload = '<script>alert("xss")</script> & \'test\'';
      const escaped = '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;';
      expect(highlightText(payload, '')).toBe(escaped);
      expect(highlightText(payload, 'a')).toBe(escaped);
      expect(highlightText(payload, 'nomatch')).toBe(escaped);
    });

    it('escapes XSS vectors when query matches inside HTML payload', () => {
      const highlighted = highlightText('<img src=x onerror=alert(1)> Allah', 'onerror Allah');
      expect(highlighted).toBe(
        '&lt;img src=x <mark>onerror</mark>=alert(1)&gt; <mark>Allah</mark>',
      );
      expect(highlighted).not.toContain('<img');
    });

    it('prevents <mark> tag corruption and nested <mark> across overlapping tokens', () => {
      const tagToken = highlightText(
        'In the name of Allah, the Entirely Merciful',
        'Allah mark ar al',
      );
      expect(tagToken).toBe('In the name of <mark>Allah</mark>, the Entirely Merciful');
      expect(tagToken).not.toContain('<m<mark>');

      const overlap = highlightText('praised be Allah', 'praise praised');
      expect(overlap).toBe('<mark>praised</mark> be Allah');
      expect(overlap).not.toContain('<mark><mark>');
    });

    it('handles regex metacharacters and diacritic-insensitive Arabic highlighting safely', () => {
      expect(highlightText('Allah (test) [1]', '(test) [1] .*+?')).toBe(
        'Allah <mark>(test)</mark> <mark>[1]</mark>',
      );
      const ar = highlightText('<b>بِسْمِ</b> اللَّهِ', 'بسم الله');
      expect(ar).toBe('&lt;b&gt;<mark>بِسْمِ</mark>&lt;/b&gt; <mark>اللَّهِ</mark>');
    });
  });

  describe('handleNavigateQuery (Instant Navigation)', () => {
    it('handles exact verse key and range navigation', async () => {
      const results = await handleNavigateQuery('2:255');
      const ayah = results.find(
        (r) => r.resultType === SearchNavigationType.AYAH && r.key === '2:255',
      );
      expect(ayah?.name).toContain('Surah Al-Baqarah 2:255');

      const rangeResults = await handleNavigateQuery('1:1-7');
      const range = rangeResults.find((r) => r.resultType === SearchNavigationType.RANGE);
      expect(range?.key).toBe('1:1-7');
    });

    it('handles natural language verse search like "surah 2 ayah 255" and "surah baqarah 255"', async () => {
      const res1 = await handleNavigateQuery('surah 2 ayah 255');
      expect(res1.some((r) => r.key === '2:255')).toBe(true);

      const res2 = await handleNavigateQuery('surah baqarah 255');
      expect(res2.some((r) => r.key === '2:255')).toBe(true);

      const res3 = await handleNavigateQuery('chapter 36 verse 58');
      expect(res3.some((r) => r.key === '36:58')).toBe(true);
    });

    it('handles page, juz, hizb, and rub el hizb navigation', async () => {
      expect(
        (await handleNavigateQuery('page 50')).some(
          (r) => r.resultType === SearchNavigationType.PAGE && r.key === '50',
        ),
      ).toBe(true);
      expect(
        (await handleNavigateQuery('صفحة ۵۰')).some(
          (r) => r.resultType === SearchNavigationType.PAGE && r.key === '50',
        ),
      ).toBe(true);
      expect(
        (await handleNavigateQuery('juz 29')).some(
          (r) => r.resultType === SearchNavigationType.JUZ && r.key === '29',
        ),
      ).toBe(true);
      expect(
        (await handleNavigateQuery('hizb 10')).some(
          (r) => r.resultType === SearchNavigationType.HIZB && r.key === '10',
        ),
      ).toBe(true);
      expect(
        (await handleNavigateQuery('rub 15')).some(
          (r) => r.resultType === SearchNavigationType.RUB_EL_HIZB && r.key === '15',
        ),
      ).toBe(true);
    });

    it('handles popular Ayahs and surah name searches in English and Arabic', async () => {
      expect((await handleNavigateQuery('ayatul kursi')).some((r) => r.key === '2:255')).toBe(true);
      expect((await handleNavigateQuery('amanar rasul')).some((r) => r.key === '2:285')).toBe(true);
      expect(
        (await handleNavigateQuery('fatihah')).some(
          (r) => r.resultType === SearchNavigationType.SURAH && r.key === '1',
        ),
      ).toBe(true);
      expect(
        (await handleNavigateQuery('الملك')).some(
          (r) => r.resultType === SearchNavigationType.SURAH && r.key === '67',
        ),
      ).toBe(true);
    });

    it('handles Eastern Arabic numerals, empty queries, and oversized queries safely', async () => {
      expect((await handleNavigateQuery('۲:۲۵۵')).some((r) => r.key === '2:255')).toBe(true);
      expect(await handleNavigateQuery('')).toEqual([]);
      const longQuery = `2:255 ${'extra '.repeat(100)}`;
      expect(normalizeQuery(longQuery).length).toBeLessThanOrEqual(MAX_SEARCH_QUERY_LENGTH);
      await expect(handleNavigateQuery(longQuery)).resolves.toBeInstanceOf(Array);
    });
  });

  describe('handleSearchQuery (Full Search Engine & Bounds)', () => {
    it('searches by Arabic text and English translation text', async () => {
      const ar = await handleSearchQuery({ query: 'الله لا اله الا هو', page: 1, perPage: 10 });
      expect(ar.result.verses.some((v: any) => v.key === '2:255')).toBe(true);

      const en = await handleSearchQuery({ query: 'praise be to Allah', page: 1, perPage: 10 });
      expect(en.result.verses.some((v: any) => v.key === '1:2' || v.key === '27:59')).toBe(true);
    });

    it('supports highlight markup and pagination', async () => {
      const hl = await handleSearchQuery({ query: 'praise', page: 1, perPage: 5, highlight: 1 });
      expect(hl.result.verses[0].name).toContain('<mark>');

      const p1 = await handleSearchQuery({ query: 'Allah', page: 1, perPage: 5 });
      const p2 = await handleSearchQuery({ query: 'Allah', page: 2, perPage: 5 });
      expect(p1.result.verses).toHaveLength(5);
      expect(p2.pagination.currentPage).toBe(2);
      expect(p2.result.verses[0].key).not.toBe(p1.result.verses[0].key);
    });

    it('caps perPage at 50 and normalizes invalid pagination, long queries, and token counts', async () => {
      const capped = await handleSearchQuery({ query: 'Allah', page: 1, perPage: 500 });
      expect(capped.pagination.perPage).toBe(MAX_SEARCH_PER_PAGE);
      expect(capped.result.verses.length).toBeLessThanOrEqual(MAX_SEARCH_PER_PAGE);

      const badPaging = await handleSearchQuery({
        query: 'Allah',
        page: -3,
        perPage: Number.POSITIVE_INFINITY,
      });
      expect(badPaging.pagination.currentPage).toBe(1);
      expect(badPaging.pagination.perPage).toBe(10);

      const zeroPaging = await handleSearchQuery({ query: 'Allah', page: 0, perPage: 0 });
      expect(zeroPaging.pagination.currentPage).toBe(1);
      expect(zeroPaging.pagination.perPage).toBe(10);

      const manyTokens = `${Array.from({ length: 10 }, () => 'Allah').join(' ')} nonexistenttoken`;
      const bounded = await handleSearchQuery({ query: manyTokens, page: 1, perPage: 5 });
      expect(bounded.result.verses.length).toBeGreaterThan(0);

      const longSearch = await handleSearchQuery({
        query: `Allah ${'x'.repeat(250)}`,
        page: 1,
        perPage: 5,
      });
      expect(longSearch.result.verses).toEqual([]);
    });

    it('handles empty or whitespace queries gracefully', async () => {
      const res = await handleSearchQuery({ query: '' });
      expect(res.result.navigation).toEqual([]);
      expect(res.result.verses).toEqual([]);
      expect(res.pagination.totalRecords).toBe(0);
    });
  });
});
