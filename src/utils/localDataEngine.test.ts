/* eslint-disable max-lines, react-func/max-lines-per-function, @typescript-eslint/naming-convention */
import { describe, expect, it } from 'vitest';

import { BoundedLruMap } from './boundedLruMap';
import {
  _getCacheStateForTesting,
  getLocalApiResponse,
  handleLocalApiRequest,
  initializeLocalDataEngine,
  resolveDataFile,
} from './localDataEngine';

describe('Local Data Query Engine', () => {
  it('initializes cleanly without errors', async () => {
    await expect(initializeLocalDataEngine()).resolves.toBeUndefined();
  });

  describe('Chapters Endpoints', () => {
    it('serves chapters list in english', async () => {
      const res = await getLocalApiResponse('/chapters', { language: 'en' });
      expect(res).toBeDefined();
      expect(res.chapters).toHaveLength(114);
      expect(res.chapters[0].id).toBe(1);
      expect(res.chapters[0].name_simple).toBe('Al-Fatihah');
    });

    it('serves chapters list in persian/arabic if requested', async () => {
      const resFa = await getLocalApiResponse('/chapters', { language: 'fa' });
      expect(resFa.chapters).toHaveLength(114);

      const resAr = await getLocalApiResponse('/chapters', { language: 'ar' });
      expect(resAr.chapters).toHaveLength(114);
    });

    it('serves single chapter by numeric id', async () => {
      const res = await getLocalApiResponse('/chapters/1');
      expect(res).toBeDefined();
      expect(res.chapter).toBeDefined();
      expect(res.chapter.id).toBe(1);
      expect(res.chapter.name_simple).toBe('Al-Fatihah');
      expect(res.chapter.verses_count).toBe(7);
    });

    it('serves single chapter by slug', async () => {
      const res = await getLocalApiResponse('/chapters/al-fatihah');
      expect(res).toBeDefined();
      expect(res.chapter.id).toBe(1);
    });

    it('serves chapter info correctly', async () => {
      const res = await getLocalApiResponse('/chapters/1/info', { language: 'en' });
      expect(res).toBeDefined();
      expect(res.chapter_info).toBeDefined();
      expect(res.chapter_info.chapter_id).toBe(1);
      expect(res.chapter_info.text).toContain('Al-Fatihah');
    });
  });

  describe('Pages Lookup Endpoint', () => {
    it('serves full 604 pages lookup for Mushaf 2', async () => {
      const res = await getLocalApiResponse('/pages/lookup', { mushaf: 2 });
      expect(res).toBeDefined();
      expect(res.total_page || res.totalPage).toBe(604);
      expect(res.pages['1']).toBeDefined();
      expect(res.pages['1'].first_verse_key).toBe('1:1');
      expect(res.pages['1'].last_verse_key).toBe('1:7');
    });

    it('serves pages lookup for Mushaf 1', async () => {
      const res = await getLocalApiResponse('/pages/lookup', { mushaf: 1 });
      expect(res).toBeDefined();
      expect(res.pages['604']).toBeDefined();
    });

    it('filters lookup pages and scopes lookupRange by chapter_number', async () => {
      const res = await getLocalApiResponse('/pages/lookup', { chapter_number: 1, mushaf: 2 });
      expect(res).toBeDefined();
      expect(Object.keys(res.pages)).toEqual(['1']);
      expect(res.lookupRange).toEqual({ from: '1:1', to: '1:7' });

      const resChapter3 = await getLocalApiResponse('/pages/lookup', {
        chapter_number: 3,
        mushaf: 2,
      });
      expect(resChapter3.lookupRange).toEqual({ from: '3:1', to: '3:200' });
      expect(Object.keys(resChapter3.pages)).toContain('50');
      expect(Object.keys(resChapter3.pages)).toContain('76');
    });

    it('scopes lookupRange for juz_number', async () => {
      const resJuz1 = await getLocalApiResponse('/pages/lookup', { juz_number: 1, mushaf: 2 });
      expect(resJuz1.lookupRange).toEqual({ from: '1:1', to: '2:141' });
    });
  });

  describe('Verses by Page Endpoint', () => {
    it('serves page 1 verses with full word glyphs', async () => {
      const res = await getLocalApiResponse('/verses/by_page/1', { words: 'true', mushaf: 2 });
      expect(res).toBeDefined();
      expect(res.verses).toHaveLength(7);
      expect(res.verses[0].words).toBeDefined();
      expect(res.verses[0].words[0].code_v1 || res.verses[0].words[0].codeV1).toBeDefined();
      expect(res.verses[0].words[0].text_uthmani).toBe('بِسْمِ');
    });

    it('dynamically stitches single translation when translations param is present', async () => {
      const res = await getLocalApiResponse('/verses/by_page/1', { translations: '860' });
      expect(res.verses).toHaveLength(7);
      expect(res.verses[0].translations).toBeDefined();
      expect(res.verses[0].translations).toHaveLength(1);
      expect(res.verses[0].translations[0].resource_id).toBe(860);
      expect(res.verses[0].translations[0].text).toContain('Name of Allah');
    });

    it('dynamically stitches multiple translations when comma-separated translations param is present', async () => {
      const res = await getLocalApiResponse('/verses/by_page/1', { translations: '860,861' });
      expect(res.verses[0].translations).toHaveLength(2);
      expect(res.verses[0].translations[0].resource_id).toBe(860);
      expect(res.verses[0].translations[1].resource_id).toBe(861);
    });
  });

  describe('Verses by Chapter Endpoint', () => {
    it('serves verses by chapter with default pagination', async () => {
      const res = await getLocalApiResponse('/verses/by_chapter/1', {});
      expect(res).toBeDefined();
      expect(res.verses).toHaveLength(7);
      expect(res.pagination.total_records).toBe(7);
      expect(res.pagination.current_page).toBe(1);
    });

    it('supports custom per_page and page slicing', async () => {
      const res = await getLocalApiResponse('/verses/by_chapter/1', { per_page: 3, page: 2 });
      expect(res.verses).toHaveLength(3);
      expect(res.verses[0].verse_key).toBe('1:4');
      expect(res.pagination.current_page).toBe(2);
      expect(res.pagination.total_pages).toBe(3);
      expect(res.pagination.next_page).toBe(3);
    });

    it('supports from and to verse slicing within chapter', async () => {
      const res = await getLocalApiResponse('/verses/by_chapter/1', {
        from: '1:2',
        to: '1:5',
        per_page: 'all',
      });
      expect(res.verses).toHaveLength(4);
      expect(res.verses[0].verse_key).toBe('1:2');
      expect(res.verses[3].verse_key).toBe('1:5');
    });

    it('stitches translations in chapter verses query', async () => {
      const res = await getLocalApiResponse('/verses/by_chapter/1', {
        translations: 860,
        per_page: 'all',
      });
      expect(res.verses[0].translations[0].resource_id).toBe(860);
      expect(res.verses[0].translations[0].text).toContain('Name of Allah');
    });
  });

  describe('Verses by Juz, Hizb, Rub el Hizb, Range, Key', () => {
    it('serves verses by juz', async () => {
      const res = await getLocalApiResponse('/verses/by_juz/1', { per_page: 5, page: 1 });
      expect(res.verses).toHaveLength(5);
      expect(res.pagination.total_records).toBeGreaterThan(100);
      expect(res.verses[0].juz_number).toBe(1);
    });

    it('serves verses by hizb', async () => {
      const res = await getLocalApiResponse('/verses/by_hizb/1', { per_page: 5 });
      expect(res.verses).toHaveLength(5);
      expect(res.verses[0].hizb_number).toBe(1);
    });

    it('serves verses by rub el hizb', async () => {
      const res = await getLocalApiResponse('/verses/by_rub_el_hizb/1', { per_page: 5 });
      expect(res.verses).toHaveLength(5);
      expect(res.verses[0].rub_el_hizb_number).toBe(1);
    });

    it('serves verses by range', async () => {
      const res = await getLocalApiResponse('/verses/by_range', {
        from: '1:1',
        to: '1:7',
        per_page: 'all',
      });
      expect(res.verses).toHaveLength(7);
      expect(res.verses[0].verse_key).toBe('1:1');
      expect(res.verses[6].verse_key).toBe('1:7');
    });

    it('serves verse by single key', async () => {
      const res = await getLocalApiResponse('/verses/by_key/1:1', { translations: '860' });
      expect(res.verse).toBeDefined();
      expect(res.verse.verse_key).toBe('1:1');
      expect(res.verse.translations[0].resource_id).toBe(860);
    });
  });

  describe('Verses Filter Endpoint', () => {
    it('returns verse metadata and page numbers for given filters', async () => {
      const res = await getLocalApiResponse('/verses/filter', { filters: '1:1,1:2' });
      expect(res.verses).toHaveLength(2);
      expect(res.verses[0].verse_key).toBe('1:1');
      expect(res.verses[0].page_number).toBe(1);
      expect(res.verses[1].verse_key).toBe('1:2');
    });
  });

  describe('Resources Endpoints', () => {
    it('serves available translations list', async () => {
      const res = await getLocalApiResponse('/resources/translations');
      expect(res.translations).toBeDefined();
      expect(res.translations.length).toBeGreaterThan(0);
    });

    it('filters translations list by requested IDs', async () => {
      const res = await getLocalApiResponse('/resources/translations/filter', {
        translations: '860,84',
      });
      expect(res.translations).toHaveLength(2);
      const ids = res.translations.map((t: any) => t.id);
      expect(ids).toContain(860);
      expect(ids).toContain(84);
    });

    it('serves tafsirs, languages, and word-by-word translations', async () => {
      const tafsirs = await getLocalApiResponse('/resources/tafsirs');
      expect(tafsirs.tafsirs).toBeDefined();

      const languages = await getLocalApiResponse('/resources/languages');
      expect(languages.languages).toBeDefined();

      const wbw = await getLocalApiResponse('/resources/word_by_word_translations');
      expect(wbw.word_by_word_translations).toHaveLength(6);
    });
  });

  describe('Audio Endpoints', () => {
    it('serves available reciters', async () => {
      const res = await getLocalApiResponse('/audio/reciters');
      expect(res.reciters).toBeDefined();
      expect(res.reciters.length).toBeGreaterThan(0);
    });

    it('serves single reciter details', async () => {
      const res = await getLocalApiResponse('/audio/reciters/9');
      expect(res.reciter).toBeDefined();
      expect(res.reciter.id).toBe(9);
      expect(res.reciter.name).toContain('Minshawi');
    });

    it('serves chapter audio files with timing segments', async () => {
      const res = await getLocalApiResponse('/audio/reciters/9/audio_files', {
        chapter: 1,
        segments: true,
      });
      expect(res.audio_files).toBeDefined();
      expect(res.audio_files[0].chapter_id).toBe(1);
      expect(res.audio_files[0].audio_url).toBe('/audio/reciters/9/001.mp3');
      expect(res.audio_files[0].verse_timings).toBeDefined();
    });

    it('serves verse timestamp lookup', async () => {
      const res = await getLocalApiResponse('/audio/reciters/9/timestamp', { verse_key: '1:1' });
      expect(res.result).toBeDefined();
      expect(res.result.timestamp_from).toBe(0);
      expect(res.result.timestamp_to).toBe(5040);
    });
  });

  describe('Advanced Copy & Footnotes', () => {
    it('serves advanced copy text for range', async () => {
      const res = await getLocalApiResponse('/verses/advanced_copy', { from: '1:1', to: '1:3' });
      expect(res.result).toBeDefined();
      expect(res.result).toContain('1:1');
      expect(res.result).toContain('1:3');
    });

    it('serves footnote fallback cleanly', async () => {
      const res = await getLocalApiResponse('/foot_notes/195932');
      expect(res.foot_note).toBeDefined();
      expect(res.foot_note.id).toBe(195932);
    });
  });

  describe('Word-by-Word Multi-Language Translations', () => {
    it('serves list of available WBW languages (en, fa, ur, tr, id, bn)', async () => {
      const res = await handleLocalApiRequest('resources/word_by_word_translations');
      expect(res.word_by_word_translations).toBeDefined();
      expect(res.word_by_word_translations).toHaveLength(6);
      const isoCodes = res.word_by_word_translations.map((w: any) => w.iso_code);
      expect(isoCodes).toEqual(['en', 'fa', 'ur', 'tr', 'id', 'bn']);
    });

    it('stitches Persian word-by-word translations when word_translation_language is fa in by_chapter', async () => {
      const res = await handleLocalApiRequest('verses/by_chapter/1', {
        words: 'true',
        word_translation_language: 'fa',
      });
      expect(res).toBeDefined();
      expect(res.verses).toBeDefined();
      expect(res.verses.length).toBeGreaterThan(0);
      const firstWord = res.verses[0].words[0];
      expect(firstWord.translation.text).toBe('به نام');
      expect(firstWord.translation.language_name).toBe('persian');
      expect(firstWord.translation.language_id).toBe(43);
    });

    it('stitches Persian word-by-word translations when word_translation_language is fa in by_page', async () => {
      const res = await handleLocalApiRequest('verses/by_page/1', {
        words: 'true',
        word_translation_language: 'fa',
      });
      expect(res).toBeDefined();
      expect(res.verses).toBeDefined();
      expect(res.verses.length).toBeGreaterThan(0);
      const firstWord = res.verses[0].words[0];
      expect(firstWord.translation.text).toBe('به نام');
      expect(firstWord.translation.language_name).toBe('persian');
      expect(firstWord.translation.language_id).toBe(43);
    });

    it('stitches Persian word-by-word translations when word_translation_language is fa in by_juz', async () => {
      const res = await handleLocalApiRequest('verses/by_juz/1', {
        words: 'true',
        word_translation_language: 'fa',
        per_page: 5,
      });
      expect(res).toBeDefined();
      expect(res.verses).toBeDefined();
      expect(res.verses.length).toBeGreaterThan(0);
      const firstWord = res.verses[0].words[0];
      expect(firstWord.translation.text).toBe('به نام');
      expect(firstWord.translation.language_name).toBe('persian');
      expect(firstWord.translation.language_id).toBe(43);
    });

    it('preserves English word-by-word translations when word_translation_language is en or default', async () => {
      const res = await handleLocalApiRequest('verses/by_chapter/1', {
        words: 'true',
      });
      const firstWord = res.verses[0].words[0];
      expect(firstWord.translation.text).toBe('In (the) name');
      expect(firstWord.translation.language_name).toBe('english');
      expect(firstWord.translation.language_id).toBe(38);
    });
  });

  describe('Offline Search & Navigation Endpoints', () => {
    it('serves instant navigation suggestions via /navigate', async () => {
      const res = await getLocalApiResponse('/navigate', { query: '2:255' });
      expect(res.result).toBeDefined();
      expect(res.result.navigation).toBeDefined();
      expect(res.result.navigation.some((n: any) => n.key === '2:255')).toBe(true);
    });

    it('serves full-text search results via /search', async () => {
      const res = await getLocalApiResponse('/search', {
        query: 'praise be to Allah',
        page: 1,
        per_page: 5,
      });
      expect(res.result).toBeDefined();
      expect(res.result.verses).toBeDefined();
      expect(res.result.verses.length).toBeGreaterThan(0);
      expect(res.pagination.totalRecords || res.pagination.total_records).toBeGreaterThan(0);
    });
  });

  describe('Learning Plans & Auth Endpoints', () => {
    it('serves empty courses response gracefully', async () => {
      const res = await getLocalApiResponse('/courses', { myCourses: false, languages: ['en'] });
      expect(res.data).toEqual([]);
      expect(res.pagination).toBeDefined();
    });

    it('serves auth/courses endpoint gracefully', async () => {
      const res = await getLocalApiResponse('/auth/courses', {
        myCourses: false,
        languages: ['en'],
      });
      expect(res.data).toEqual([]);
      expect(res.pagination).toBeDefined();
    });

    it('serves courses count endpoint', async () => {
      const res = await getLocalApiResponse('/courses/count');
      expect(res.count).toBe(0);
    });
  });

  describe('IndoPak Script Text Integration', () => {
    it('serves authentic IndoPak script text on verses and words', async () => {
      const res = await getLocalApiResponse('/verses/by_chapter/1', {
        per_page: 1,
        words: 'true',
      });
      expect(res.verses).toHaveLength(1);
      const firstWord = res.verses[0].words[0];
      expect(firstWord.text_indopak).toBe('بِسۡمِ');
      expect(firstWord.textIndopak).toBe('بِسۡمِ');
    });

    it('serves authentic IndoPak script text for by_page endpoint', async () => {
      const res = await getLocalApiResponse('/verses/by_page/1', { words: 'true' });
      expect(res.verses.length).toBeGreaterThan(0);
      const firstWord = res.verses[0].words[0];
      expect(firstWord.text_indopak).toBe('بِسۡمِ');
    });
  });

  describe('Security Containment, Validation, Bounded LRU, and DoS Bounds', () => {
    it('rejects path traversal, null bytes, backslashes, absolute paths, and encoded traversal in resolveDataFile', async () => {
      const unsafePaths = [
        '',
        '../../package.json',
        '../qdc_evil/chapters.json',
        'chapters.json\0.txt',
        '..\\package.json',
        '/etc/passwd',
        '%2e%2e/package.json',
        'chapters%2f1-info.json',
        'chapters%5c1-info.json',
        'chapters.json%00.json',
      ];
      await Promise.all(
        unsafePaths.map((unsafe) =>
          expect(resolveDataFile(unsafe)).rejects.toThrow('Invalid data path'),
        ),
      );
    });

    it('rejects malformed, out-of-range, and traversal IDs across endpoints', async () => {
      const invalidCalls = [
        getLocalApiResponse('/chapters/0/info'),
        getLocalApiResponse('/chapters/115/info'),
        getLocalApiResponse('/chapters/../../package.json/info'),
        getLocalApiResponse('/verses/by_page/0'),
        getLocalApiResponse('/verses/by_page/605'),
        getLocalApiResponse('/verses/by_chapter/0'),
        getLocalApiResponse('/verses/by_chapter/1.5'),
        getLocalApiResponse('/verses/by_chapter/115'),
        getLocalApiResponse('/verses/by_juz/31'),
        getLocalApiResponse('/verses/by_hizb/61'),
        getLocalApiResponse('/verses/by_rub_el_hizb/241'),
        getLocalApiResponse('/verses/by_key/999:1'),
        getLocalApiResponse('/audio/reciters/../../package.json/info'),
        getLocalApiResponse('/audio/reciters/99999'),
        getLocalApiResponse('/audio/reciters/9/audio_files', { chapter: '115' }),
        getLocalApiResponse('/audio/reciters/9/timestamp', { verse_key: 'bad' }),
      ];
      await Promise.all(invalidCalls.map((call) => expect(call).rejects.toThrow()));
    });

    it('wires BoundedLruMap into all 5 caches and avoids poisoning cache with bogus translation IDs', async () => {
      await initializeLocalDataEngine();
      const caches = _getCacheStateForTesting();
      expect(caches.translationsMap).toBeInstanceOf(BoundedLruMap);
      expect(caches.tafsirDataCache).toBeInstanceOf(BoundedLruMap);
      expect(caches.audioTimestampsByChapter).toBeInstanceOf(BoundedLruMap);
      expect(caches.chapterInfoCache).toBeInstanceOf(BoundedLruMap);
      expect(caches.wbwTranslationsMap).toBeInstanceOf(BoundedLruMap);

      await getLocalApiResponse('/verses/by_page/1', { translations: '999999' });
      expect(caches.translationsMap.has(999999)).toBe(false);
      expect(caches.translationsMap.has(860)).toBe(true);
    });

    it('caps translation IDs at 10 deduplicated positive integers and bounds pagination', async () => {
      const manyTranslations = '0,-1,1.5,860,860,861,84,1,2,3,4,5,6,7,8,9,10,11';
      const pageRes = await getLocalApiResponse('/verses/by_page/1', {
        translations: manyTranslations,
      });
      expect(pageRes.verses[0].translations).toHaveLength(10);

      const chRes = await getLocalApiResponse('/verses/by_chapter/2', {
        per_page: 'all',
        page: -2,
      });
      expect(chRes.verses).toHaveLength(286);
      expect(chRes.verses[0].verse_key).toBe('2:1');
      expect(chRes.pagination.current_page).toBe(1);

      const juzRes = await getLocalApiResponse('/verses/by_juz/30', { per_page: 'all' });
      expect(juzRes.verses).toHaveLength(50);

      const rangeRes = await getLocalApiResponse('/verses/by_range', {
        from: '1:1',
        to: '114:6',
        per_page: 999999,
      });
      expect(rangeRes.verses).toHaveLength(50);
    });

    it('caps verses/filter at 50 keys and enforces bounds on verses/advanced_copy', async () => {
      const keys = Array.from({ length: 65 }, (_, i) => `2:${i + 1}`).concat(['bad', '999:1']);
      const filterRes = await getLocalApiResponse('/verses/filter', { filters: keys.join(',') });
      expect(filterRes.verses).toHaveLength(50);

      await expect(getLocalApiResponse('/verses/advanced_copy', {})).rejects.toThrow();
      await expect(
        getLocalApiResponse('/verses/advanced_copy', { from: '1:1', to: '114:6' }),
      ).rejects.toThrow();
    });

    it('ignores prototype-key inputs in WBW language and tafsir slug lookups', async () => {
      await initializeLocalDataEngine();
      const caches = _getCacheStateForTesting();
      const protoKeys = ['toString', 'constructor', '__proto__'];

      await Promise.all(
        protoKeys.map(async (protoKey) => {
          const wbwRes = await getLocalApiResponse('/verses/by_page/1', {
            words: 'true',
            word_translation_language: protoKey,
          });
          expect(wbwRes.verses).toHaveLength(7);
          expect(wbwRes.verses[0].words[0].translation.language_name).toBe('english');
          expect(caches.wbwTranslationsMap.has(protoKey)).toBe(false);
          expect(caches.wbwTranslationsMap.has('undefined')).toBe(false);

          const tafsirRes = await getLocalApiResponse(`/tafsirs/${protoKey}/by_ayah/1:1`);
          expect(tafsirRes.tafsir.resource_id).toBe(171);
        }),
      );
    });

    it('rejects missing tafsir verse 999:999, directories in resolveDataFile, and array params in verses/by_range', async () => {
      await expect(getLocalApiResponse('/tafsirs/171/by_ayah/999:999')).rejects.toThrow(
        'Verse not found in tafsir: 999:999',
      );
      await expect(resolveDataFile('chapters')).rejects.toThrow('Invalid data path');
      await expect(
        getLocalApiResponse('/verses/by_range', { from: ['1:1'], to: '1:3' }),
      ).rejects.toThrow('Invalid from verse key');
      await expect(
        getLocalApiResponse('/verses/by_range', { from: '1:1', to: ['1:3'] }),
      ).rejects.toThrow('Invalid to verse key');
      await expect(
        getLocalApiResponse('/pages/lookup', {
          chapter_number: 1,
          from: '999:1',
          to: '999:999',
        }),
      ).rejects.toThrow('Invalid from or to verse key');
    });

    it('rejects partial or malformed from/to ranges in pages/lookup while preserving valid one-sided ranges', async () => {
      const invalidRangeQueries = [
        { from: 'bad', to: '1:7' },
        { from: '999:999' },
        { to: 'bad' },
        { from: '1:1', to: '999:999' },
        { from: 0 },
        { from: ['1:1'], to: '1:7' },
      ];

      await Promise.all(
        invalidRangeQueries.map((query) =>
          expect(getLocalApiResponse('/pages/lookup', query)).rejects.toThrow(
            'Invalid from or to verse key',
          ),
        ),
      );

      const fromOnly = await getLocalApiResponse('/pages/lookup', { from: '2:1' });
      expect(fromOnly.lookupRange).toEqual({ from: '2:1', to: '114:6' });

      const toOnly = await getLocalApiResponse('/pages/lookup', { to: '2:7' });
      expect(toOnly.lookupRange).toEqual({ from: '1:1', to: '2:7' });

      const chapterScoped = await getLocalApiResponse('/pages/lookup', {
        chapter_number: 2,
        from: '1',
        to: '7',
      });
      expect(chapterScoped.lookupRange).toEqual({ from: '2:1', to: '2:7' });
    });
  });
});
