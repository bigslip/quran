/* eslint-disable max-lines, react-func/max-lines-per-function, @typescript-eslint/naming-convention */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  fetcher,
  clearServerApiCache,
  getServerApiCacheSize,
  OFFLINE_ERROR,
  STATIC_DEDUPING_INTERVAL,
  DYNAMIC_DEDUPING_INTERVAL,
  staticDataSWRConfig,
  dynamicDataSWRConfig,
  getChapterVerses,
  getAvailableTranslations,
  getTafsirs,
  getNewSearchResults,
  getAdvancedCopyRawResult,
  getChapter,
  getTafsirContent,
} from '@/api';
import { QURAN_READER_SWR_CONFIG } from '@/components/QuranReader/api';
import { MushafLines, QuranFont } from '@/types/QuranReader';
import { SearchMode } from '@/types/Search/SearchRequestParams';

vi.mock('@/redux/defaultSettings/util', () => ({
  getTranslationsInitialState: () => ({
    selectedTranslations: [131],
  }),
  getReadingPreferencesInitialState: () => ({
    selectedWordByWordLocale: 'en',
    selectedReflectionLanguages: ['en'],
    selectedLessonLanguages: ['en'],
  }),
  getTafsirsInitialState: () => ({
    selectedTafsirs: ['en-tafsir'],
  }),
  getQuranReaderStylesInitialState: () => ({
    quranFont: 'qpc_uthmani_hafs',
    mushafLines: '16_lines',
  }),
}));

describe('API & SWR Caching Module', () => {
  describe('SWR Caching Constants and Configurations', () => {
    it('exports STATIC_DEDUPING_INTERVAL as 60000ms', () => {
      expect(STATIC_DEDUPING_INTERVAL).toBe(60000);
    });

    it('exports DYNAMIC_DEDUPING_INTERVAL as 2000ms', () => {
      expect(DYNAMIC_DEDUPING_INTERVAL).toBe(2000);
    });

    it('exports staticDataSWRConfig with focus/reconnect disabled and 60s deduping', () => {
      expect(staticDataSWRConfig).toEqual({
        dedupingInterval: 60000,
        revalidateOnFocus: false,
        revalidateOnReconnect: false,
        revalidateIfStale: false,
      });
    });

    it('exports dynamicDataSWRConfig with focus revalidation and 2s deduping', () => {
      expect(dynamicDataSWRConfig).toEqual({
        dedupingInterval: 2000,
        revalidateOnFocus: true,
        revalidateOnReconnect: false,
      });
    });

    it('exports QURAN_READER_SWR_CONFIG with 60s deduping and immutable settings', () => {
      expect(QURAN_READER_SWR_CONFIG.dedupingInterval).toBe(60000);
      expect(QURAN_READER_SWR_CONFIG.revalidateOnFocus).toBe(false);
      expect(QURAN_READER_SWR_CONFIG.revalidateOnReconnect).toBe(false);
      expect(QURAN_READER_SWR_CONFIG.revalidateIfStale).toBe(false);
    });
  });

  describe('fetcher', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      vi.restoreAllMocks();
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('fetches and returns camelized JSON data on 200 OK', async () => {
      const mockData = {
        chapter_id: 1,
        verse_count: 7,
        translated_name: {
          name: 'The Opener',
          language_name: 'english',
        },
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      } as Response);

      const result = await fetcher<any>('https://api.qurancdn.com/api/qdc/chapters/1');

      expect(result).toEqual({
        chapterId: 1,
        verseCount: 7,
        translatedName: {
          name: 'The Opener',
          languageName: 'english',
        },
      });
    });

    it('returns raw Response object when fullResponse is true', async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        headers: new Headers(),
      } as Response;

      global.fetch = vi.fn().mockResolvedValue(mockResponse);

      const result = await fetcher('https://api.qurancdn.com/api/qdc/chapters/1', {}, true);
      expect(result).toBe(mockResponse);
    });

    it('throws HTTP error on 404 or 500 status', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      } as Response);

      await expect(fetcher('https://api.qurancdn.com/api/qdc/not-found')).rejects.toThrow(
        'Request failed with status 404: Not Found',
      );
    });

    it('throws OFFLINE error when navigator.onLine is false in browser', async () => {
      const originalOnLine = window.navigator.onLine;
      Object.defineProperty(window.navigator, 'onLine', {
        value: false,
        configurable: true,
      });

      await expect(fetcher('https://api.qurancdn.com/api/qdc/chapters')).rejects.toThrow(
        OFFLINE_ERROR,
      );

      Object.defineProperty(window.navigator, 'onLine', {
        value: originalOnLine,
        configurable: true,
      });
    });
  });

  describe('API Endpoints', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      vi.restoreAllMocks();
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('getChapterVerses calls verses endpoint', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ verses: [{ id: 1, verse_key: '1:1' }] }),
      } as Response);

      const res = await getChapterVerses(1, 'en');
      expect(res.verses).toHaveLength(1);
      expect(res.verses[0].verseKey).toBe('1:1');
    });

    it('getAvailableTranslations calls translations endpoint', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ translations: [{ id: 131, name: 'Dr. Mustafa Khattab' }] }),
      } as Response);

      const res = await getAvailableTranslations('en');
      expect(res.translations).toHaveLength(1);
      expect(res.translations[0].name).toBe('Dr. Mustafa Khattab');
    });

    it('getTafsirs calls tafsirs endpoint', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ tafsirs: [{ id: 16, name: 'Tafsir Ibn Kathir' }] }),
      } as Response);

      const res = await getTafsirs('en');
      expect(res.tafsirs).toHaveLength(1);
      expect(res.tafsirs[0].name).toBe('Tafsir Ibn Kathir');
    });
  });

  describe('serverApiCache SSR security, immutability, and LRU bounds', () => {
    const originalFetch = global.fetch;

    const mockJsonFetch = (payloadFactory: (url: string) => unknown) => {
      const fetchSpy = vi.fn().mockImplementation(async (input: RequestInfo) => {
        const url = typeof input === 'string' ? input : input.url;
        return {
          ok: true,
          status: 200,
          json: async () => payloadFactory(url),
        } as Response;
      });
      global.fetch = fetchSpy;
      return fetchSpy;
    };

    beforeEach(() => {
      vi.restoreAllMocks();
      vi.stubGlobal('window', undefined);
      clearServerApiCache();
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      clearServerApiCache();
      global.fetch = originalFetch;
    });

    it('caches public GET responses only when cacheablePublic is true and strips the flag from fetch init', async () => {
      const fetchSpy = mockJsonFetch(() => ({ chapter_id: 1, verses: [{ id: 1 }] }));
      const url = 'https://api.qurancdn.com/api/qdc/verses/by_chapter/1';

      const first = await fetcher<any>(url, { cacheablePublic: true });
      const second = await fetcher<any>(url, { cacheablePublic: true });

      expect(first).toEqual({ chapterId: 1, verses: [{ id: 1 }] });
      expect(second).toEqual({ chapterId: 1, verses: [{ id: 1 }] });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(getServerApiCacheSize()).toBe(1);
      expect(fetchSpy.mock.calls[0][1]).not.toHaveProperty('cacheablePublic');
    });

    it('does not cache when cacheablePublic is omitted or false, or for search/advanced copy wrappers', async () => {
      const fetchSpy = mockJsonFetch(() => ({ result: { verses: [] } }));
      const url = 'https://api.qurancdn.com/api/qdc/chapters/1';

      await fetcher(url);
      await fetcher(url, { cacheablePublic: false });
      await getNewSearchResults({ query: 'mercy', mode: SearchMode.Quick });
      await getNewSearchResults({ query: 'mercy', mode: SearchMode.Quick });
      await getAdvancedCopyRawResult({ from: '1:1', to: '1:2', raw: true } as any);
      await getAdvancedCopyRawResult({ from: '1:1', to: '1:2', raw: true } as any);

      expect(fetchSpy).toHaveBeenCalledTimes(6);
      expect(getServerApiCacheSize()).toBe(0);
    });

    it('never caches requests with credentials, sensitive headers, Request credentials/headers, POST, fullResponse, or no-store', async () => {
      const fetchSpy = mockJsonFetch(() => ({ ok: true }));
      const publicUrl = 'https://api.qurancdn.com/api/qdc/chapters/1';

      await fetcher(publicUrl, { cacheablePublic: true, credentials: 'include' });
      await fetcher(publicUrl, { cacheablePublic: true, headers: { Cookie: 'session=abc' } });
      await fetcher(publicUrl, {
        cacheablePublic: true,
        headers: new Headers({ Authorization: 'Bearer secret' }),
      });
      await fetcher(publicUrl, {
        cacheablePublic: true,
        headers: { 'x-auth-signature': 'sig' },
      });
      await fetcher(publicUrl, { cacheablePublic: true, method: 'POST' });
      await fetcher(publicUrl, { cacheablePublic: true, cache: 'no-store' });
      await fetcher(publicUrl, { cacheablePublic: true }, true);

      if (typeof Request !== 'undefined') {
        await fetcher(
          new Request(publicUrl, {
            credentials: 'include',
            headers: { authorization: 'Bearer token' },
          }),
          { cacheablePublic: true },
        );
      }

      expect(getServerApiCacheSize()).toBe(0);
      expect(fetchSpy).toHaveBeenCalledTimes(typeof Request !== 'undefined' ? 8 : 7);
    });

    it('never caches private or auth URLs even with cacheablePublic: true', async () => {
      const privateUrls = [
        '/api/proxy/auth/goal/count?type=QURAN_TIME',
        'https://api.quran.com/auth/profile',
        'https://api.quran.com/tokens/refresh',
        'https://api.quran.com/users/me/followed',
        'https://api.quran.com/bookmarks',
        'https://api.quran.com/collections',
        'https://api.quran.com/notes',
        'https://api.quran.com/preferences',
        'https://api.quran.com/reading-sessions',
        'https://api.quran.com/activity-days',
        'https://api.quran.com/streak',
        'https://api.quran.com/pinned-items',
        'https://api.quran.com/posts/my-posts',
      ];
      const fetchSpy = mockJsonFetch(() => ({ data: [] }));

      await Promise.all(privateUrls.map((url) => fetcher(url, { cacheablePublic: true })));

      expect(fetchSpy).toHaveBeenCalledTimes(privateUrls.length);
      expect(getServerApiCacheSize()).toBe(0);
    });

    it('never caches percent-encoded, double-encoded, matrix-parameter, traversal, or wrapper-interpolated private URLs', async () => {
      const bypassUrls = [
        '/api/proxy/%61uth/me',
        'https://api.quran.com/auth%2fprofile',
        'https://api.quran.com/%75sers/me',
        'https://api.quran.com/bookmarks%2F1',
        '/api/proxy/auth;matrix=1/me',
        '/api/proxy/%2561uth/me',
        'https://api.quran.com/%2561uth/me',
        '/api/proxy/chapters/%2e%2e/%61uth/me',
        '/api/proxy/chapters/..;v=1/%61uth/me',
        '/api/proxy/chapters/%2e%2e/1',
        '/api/proxy/chapters/1%00.json',
        '/api/proxy/chapters/1%5c..%5cauth',
        '/api/proxy/chapters/%ZZ',
        '/api/proxy/%2525252561uth/me',
        '/api/proxy/public%3f/../auth/me',
      ];
      const fetchSpy = mockJsonFetch(() => ({ chapter: { id: 1 }, data: [] }));

      await Promise.all(bypassUrls.map((url) => fetcher(url, { cacheablePublic: true })));
      await getChapter('../%61uth/me', 'en');
      await getTafsirContent(
        '../../users%2fme',
        '1:1',
        QuranFont.Uthmani,
        MushafLines.FifteenLines,
        'en',
      );

      expect(fetchSpy).toHaveBeenCalledTimes(bypassUrls.length + 2);
      expect(getServerApiCacheSize()).toBe(0);

      // Legitimate public UTF-8 / slug URLs should still cache cleanly
      const validSlugUrl =
        'https://api.qurancdn.com/api/qdc/chapters/%D8%A7%D9%84%D9%81%D8%A7%D8%AA%D8%AD%D8%A9';
      await fetcher(validSlugUrl, { cacheablePublic: true });
      await fetcher(validSlugUrl, { cacheablePublic: true });
      expect(getServerApiCacheSize()).toBe(1);
    });

    it('returns defensive clones so caller mutations cannot corrupt cached entries', async () => {
      mockJsonFetch(() => ({ verses: [{ id: 1 }], meta: { count: 1 } }));
      const url = 'https://api.qurancdn.com/api/qdc/verses/by_chapter/2';

      const first = await fetcher<any>(url, { cacheablePublic: true });
      first.metaData = { injected: true };
      first.verses.push({ id: 999 });
      first.meta.count = 999;

      const second = await fetcher<any>(url, { cacheablePublic: true });
      expect(second.metaData).toBeUndefined();
      expect(second.verses).toEqual([{ id: 1 }]);
      expect(second.meta).toEqual({ count: 1 });
    });

    it('evicts least-recently-used entries when exceeding 500-entry capacity', async () => {
      const fetchSpy = mockJsonFetch((url) => ({ url }));
      const base = 'https://api.qurancdn.com/api/qdc/chapters/';

      for (let i = 1; i <= 500; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        await fetcher(`${base}${i}`, { cacheablePublic: true });
      }
      expect(getServerApiCacheSize()).toBe(500);

      // Promote entry 1 to MRU via cache hit, then insert entry 501 to evict entry 2 (LRU)
      await fetcher(`${base}1`, { cacheablePublic: true });
      expect(fetchSpy).toHaveBeenCalledTimes(500);

      await fetcher(`${base}501`, { cacheablePublic: true });
      expect(getServerApiCacheSize()).toBe(500);
      expect(fetchSpy).toHaveBeenCalledTimes(501);

      // Entry 1 should still be cached; entry 2 should have been evicted
      await fetcher(`${base}1`, { cacheablePublic: true });
      expect(fetchSpy).toHaveBeenCalledTimes(501);

      await fetcher(`${base}2`, { cacheablePublic: true });
      expect(fetchSpy).toHaveBeenCalledTimes(502);
    });
  });
});
