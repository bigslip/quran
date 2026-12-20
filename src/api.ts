/* eslint-disable max-lines */
import { camelizeKeys } from 'humps';
import { NextApiRequest } from 'next';

import {
  AyahHadithsBackendResponse,
  AyahHadithsResponse,
  HadithCountResponse,
} from '@/types/Hadith';
import Language from '@/types/Language';
import { LayeredTranslationApiResponse } from '@/types/LayeredTranslation';
import { QiraatApiResponse } from '@/types/Qiraat';
import { MushafLines, QuranFont } from '@/types/QuranReader';
import { SearchRequestParams, SearchMode } from '@/types/Search/SearchRequestParams';
import NewSearchResponse from '@/types/Search/SearchResponse';
import {
  getMushafId,
  STATIC_DEDUPING_INTERVAL,
  DYNAMIC_DEDUPING_INTERVAL,
  staticDataSWRConfig,
  dynamicDataSWRConfig,
} from '@/utils/api';
import {
  makeAdvancedCopyUrl,
  makeTafsirsUrl,
  makeLanguagesUrl,
  makeAudioTimestampsUrl,
  makeChapterAudioDataUrl,
  makeAvailableRecitersUrl,
  makeTranslationsInfoUrl,
  makeTranslationsUrl,
  makeVersesUrl,
  makeJuzVersesUrl,
  makeRubVersesUrl,
  makeHizbVersesUrl,
  makeChapterInfoUrl,
  makePageVersesUrl,
  makeFootnoteUrl,
  makeChapterUrl,
  makeReciterUrl,
  makeTafsirContentUrl,
  makePagesLookupUrl,
  makeNewSearchResultsUrl,
  makeByRangeVersesUrl,
  makeWordByWordTranslationsUrl,
  makeChapterMetadataUrl,
  makeVersesFilterUrl,
  makeQiraatMatrixUrl,
  makeQiraatJuncturesCountUrl,
  makeLayeredTranslationByVerseUrl,
  makeLayeredTranslationCountWithinRangeUrl,
} from '@/utils/apiPaths';
import { BoundedLruMap } from '@/utils/boundedLruMap';
import {
  makeHadithsByAyahUrl,
  makeHadithCountWithinRangeUrl,
  transformHadithResponse,
} from '@/utils/hadith';
import { getAdditionalHeaders } from '@/utils/headers';
import { AdvancedCopyRequest, PagesLookUpRequest } from 'types/ApiRequests';
import {
  TranslationsResponse,
  AdvancedCopyRawResultResponse,
  LanguagesResponse,
  RecitersResponse,
  AudioDataResponse,
  AudioTimestampsResponse,
  TafsirsResponse,
  VersesResponse,
  ChapterInfoResponse,
  ChapterMetadataResponse,
  FootnoteResponse,
  ChapterResponse,
  ReciterResponse,
  TafsirContentResponse,
  PagesLookUpResponse,
  WordByWordTranslationsResponse,
} from 'types/ApiResponses';
import AudioData from 'types/AudioData';

export {
  STATIC_DEDUPING_INTERVAL,
  DYNAMIC_DEDUPING_INTERVAL,
  staticDataSWRConfig,
  dynamicDataSWRConfig,
};

export const OFFLINE_ERROR = 'OFFLINE';

export interface FetcherInit extends RequestInit {
  cacheablePublic?: boolean;
}

interface FetchError extends Error {
  status?: number;
  response?: Response;
}

const SERVER_CACHE_MAX_ENTRIES = 500;
const SERVER_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes cache for SSR / dev static requests
const serverApiCache = new BoundedLruMap<string, unknown>({
  maxSize: SERVER_CACHE_MAX_ENTRIES,
  ttlMs: SERVER_CACHE_TTL_MS,
});

const SENSITIVE_HEADER_NAMES = [
  'cookie',
  'authorization',
  'x-auth-signature',
  'x-proxy-signature',
  'proxy-authorization',
  'x-api-key',
];

const PRIVATE_OR_AUTH_PATH_REGEX =
  /\/(?:auth|tokens|users|bookmarks|collections|notes|preferences|reading-sessions|activity-days|goal|streak|pinned-items)(?:\/|$)/i;
const PRIVATE_SUBPATH_REGEX = /(?:\/posts\/my-posts|\/followed)(?:\/|$)/i;
const MAX_URL_DECODE_PASSES = 5;

const hasControlOrBackslash = (value: string): boolean => {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
};

const matchesPrivatePath = (pathname: string): boolean =>
  PRIVATE_OR_AUTH_PATH_REGEX.test(pathname) || PRIVATE_SUBPATH_REGEX.test(pathname);

const cloneCacheValue = <T>(value: T): T => {
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value);
  }
  if (value === undefined) {
    return value;
  }
  return JSON.parse(JSON.stringify(value)) as T;
};

const hasSensitiveHeaders = (headers?: HeadersInit): boolean => {
  if (!headers) {
    return false;
  }
  try {
    const normalized = new Headers(headers);
    return SENSITIVE_HEADER_NAMES.some((name) => normalized.has(name));
  } catch {
    return true;
  }
};

const decodePathnameIteratively = (rawPathname: string): string | null => {
  let decoded = rawPathname;
  for (let i = 0; i < MAX_URL_DECODE_PASSES; i += 1) {
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return null;
    }
    if (hasControlOrBackslash(next)) {
      return null;
    }
    if (next === decoded) {
      return decoded;
    }
    decoded = next;
  }
  return null;
};

const resolveNormalizedPathname = (decodedPathname: string): string | null => {
  const withoutMatrix = decodedPathname.replace(/;[^/]*/g, '');
  if (matchesPrivatePath(withoutMatrix) || /(?:^|\/)\.\.(?:\/|$)/.test(withoutMatrix)) {
    return null;
  }
  const normalizedSlashPath = withoutMatrix.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  const prefixedPath = normalizedSlashPath.startsWith('/')
    ? normalizedSlashPath
    : `/${normalizedSlashPath}`;
  const safeForUrlPathname = prefixedPath.replace(/\?/g, '%3F').replace(/#/g, '%23');
  const resolvedPathname = new URL(`http://localhost${safeForUrlPathname}`).pathname;
  if (hasControlOrBackslash(resolvedPathname) || /(?:^|\/)\.\.(?:\/|$)/.test(resolvedPathname)) {
    return null;
  }
  return resolvedPathname;
};

const isPrivateOrAuthUrl = (rawUrl: string): boolean => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return true;
  }
  const rawPathPart = rawUrl.split(/[?#]/)[0];
  if (
    hasControlOrBackslash(rawUrl) ||
    /%(?:00|5c)/i.test(rawUrl) ||
    /(?:^|\/)(?:\.|%2e){2}(?:\/|$)/i.test(rawPathPart)
  ) {
    return true;
  }
  try {
    const { pathname: rawPathname } = new URL(rawUrl, 'http://localhost');
    if (matchesPrivatePath(rawPathname)) {
      return true;
    }
    const decoded = decodePathnameIteratively(rawPathname);
    if (decoded === null || matchesPrivatePath(decoded)) {
      return true;
    }
    const resolvedPathname = resolveNormalizedPathname(decoded);
    if (resolvedPathname === null) {
      return true;
    }
    return matchesPrivatePath(resolvedPathname);
  } catch {
    return true;
  }
};

const canUseServerCache = (
  input: RequestInfo,
  init: FetcherInit,
  fullResponse: boolean,
  url: string,
): boolean => {
  if (typeof window !== 'undefined' || fullResponse || init.cacheablePublic !== true) {
    return false;
  }
  const requestObj = typeof input !== 'string' ? input : null;
  const method = (init.method || requestObj?.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    return false;
  }
  if (init.credentials === 'include' || requestObj?.credentials === 'include') {
    return false;
  }
  if (init.cache === 'no-store' || requestObj?.cache === 'no-store') {
    return false;
  }
  if (
    hasSensitiveHeaders(init.headers) ||
    (requestObj && hasSensitiveHeaders(requestObj.headers))
  ) {
    return false;
  }
  return !isPrivateOrAuthUrl(url);
};

const headersToRecord = (headers?: HeadersInit): Record<string, string> => {
  if (!headers) {
    return {};
  }
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return { ...(headers as Record<string, string>) };
};

export const clearServerApiCache = (): void => {
  serverApiCache.clear();
};

export const getServerApiCacheSize = (): number => serverApiCache.size;

// eslint-disable-next-line react-func/max-lines-per-function
export const fetcher = async function fetcher<T>(
  input: RequestInfo,
  init: FetcherInit = {},
  fullResponse: boolean = false,
): Promise<T> {
  // if the user is not online when making the API call
  if (typeof window !== 'undefined' && !window.navigator.onLine) {
    throw new Error(OFFLINE_ERROR);
  }

  const url = typeof input === 'string' ? input : input.url;
  const { cacheablePublic, ...fetchInit } = init;
  const allowServerCache =
    cacheablePublic === true && canUseServerCache(input, init, fullResponse, url);

  // In Node.js SSR / dev server, serve eligible public GET requests from bounded LRU cache
  if (allowServerCache) {
    const cached = serverApiCache.get(url);
    if (cached !== undefined) {
      return cloneCacheValue(cached) as T;
    }
  }

  const req: NextApiRequest = {
    url,
    method: fetchInit.method || (typeof input !== 'string' ? input.method : undefined) || 'GET',
    body: fetchInit.body,
    headers: fetchInit.headers,
    query: {},
  } as NextApiRequest;

  const additionalHeaders = getAdditionalHeaders(req);

  const reqInit: RequestInit = {
    ...fetchInit,
    headers: {
      ...headersToRecord(fetchInit.headers),
      ...additionalHeaders,
    },
  };

  const res = await fetch(input, reqInit);
  if (fullResponse) {
    return res as unknown as T;
  }
  if (!res.ok || res.status === 500 || res.status === 404) {
    const error: FetchError = new Error(
      `Request failed with status ${res.status}: ${res.statusText}`,
    );
    error.status = res.status;
    error.response = res;
    throw error;
  }
  const json = await res.json();
  const camelized = camelizeKeys(json) as T;

  if (allowServerCache) {
    serverApiCache.set(url, cloneCacheValue(camelized));
  }

  return camelized;
};

/**
 * Get the verses of a specific chapter.
 *
 * @param {string | number} id the ID of the chapter.
 * @param {string} locale the locale.
 * @param {Record<string, unknown>} params optional parameters.
 *
 * @returns {Promise<VersesResponse>}
 */
export const getChapterVerses = async (
  id: string | number,
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher<VersesResponse>(makeVersesUrl(id, locale, params), { cacheablePublic: true });

export const getRangeVerses = async (
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher<VersesResponse>(makeByRangeVersesUrl(locale, params), { cacheablePublic: true });

/**
 * Get the current available translations with the name translated in the current language.
 *
 * @param {string} language we use this to get translated names of authors in specific the current language.
 *
 * @returns {Promise<TranslationsResponse>}
 */
export const getAvailableTranslations = async (language: string): Promise<TranslationsResponse> =>
  fetcher(makeTranslationsUrl(language), { cacheablePublic: true });

/**
 * Get the current available wbw translations with the name translated in the current language.
 *
 * @param {string} language we use this to get translated names of authors in specific the current language.
 *
 * @returns {Promise<WordByWordTranslationsResponse>}
 */
export const getAvailableWordByWordTranslations = async (
  language: string,
): Promise<WordByWordTranslationsResponse> =>
  fetcher(makeWordByWordTranslationsUrl(language), { cacheablePublic: true });

/**
 * Get the current available languages with the name translated in the current language.
 *
 * @param {string} language we use this to get language names in specific the current language.
 *
 * @returns {Promise<LanguagesResponse>}
 */
export const getAvailableLanguages = async (language: string): Promise<LanguagesResponse> =>
  fetcher(makeLanguagesUrl(language), { cacheablePublic: true });

/**
 * Get list of available reciters.
 *
 * @param {string} locale  the locale.
 * @param {string[]} fields optional fields to include.
 *
 * @returns {Promise<RecitersResponse>}
 */
export const getAvailableReciters = async (
  locale: string,
  fields?: string[],
): Promise<RecitersResponse> =>
  fetcher(makeAvailableRecitersUrl(locale, fields), { cacheablePublic: true });

export const getReciterData = async (reciterId: string, locale: string): Promise<ReciterResponse> =>
  fetcher(makeReciterUrl(reciterId, locale), { cacheablePublic: true });

/**
 * Get audio file for a specific reciter and chapter.
 * additionally you can pass `segment: true` to get the timestamps
 * for each verse and words
 *
 * @param {number} reciterId
 * @param {number} chapter the id of the chapter
 * @param {boolean} segments flag to include segments.
 *
 * @returns {Promise<AudioData>}
 */
export const getChapterAudioData = async (
  reciterId: number,
  chapter: number,
  segments = false,
): Promise<AudioData> => {
  const res = await fetcher<AudioDataResponse>(
    makeChapterAudioDataUrl(reciterId, chapter, segments),
    { cacheablePublic: true },
  );

  if (res.error) {
    throw new Error(res.error);
  }
  if (res.status === 500) {
    throw new Error('server error: fail to get audio file');
  }
  const { audioFiles: audioData } = res;
  const [firstAudio] = audioData;
  if (!firstAudio) {
    throw new Error('No audio file found');
  }

  return {
    ...firstAudio,
    reciterId,
  };
};

/**
 * Get the timestamps for a specific verseKey.
 * We need this to select to move the cursor in the audio player when we click "play" in a specific verse.
 *
 * @param {number} reciterId
 * @param {number} verseKey example "1:1", meaning chapter 1, verse 1
 * @returns {Promise<AudioTimestampsResponse>}
 */
export const getVerseTimestamps = async (
  reciterId: number,
  verseKey: string,
): Promise<AudioTimestampsResponse> =>
  fetcher(makeAudioTimestampsUrl(reciterId, verseKey), { cacheablePublic: true });

/**
 * Get the information of translations by their IDs.
 *
 * @param {string} locale the current user locale.
 * @param {number[]} translations the ids of the translations selected.
 * @returns {Promise<TranslationsResponse>}
 */
export const getTranslationsInfo = async (
  locale: string,
  translations: number[],
): Promise<TranslationsResponse> =>
  fetcher(makeTranslationsInfoUrl(locale, translations), { cacheablePublic: true });

/**
 * Get the advanced copy content that will be copied to clipboard and put in a file.
 *
 * @param {AdvancedCopyRequest} params
 * @returns {Promise<AdvancedCopyRawResultResponse>}
 */
export const getAdvancedCopyRawResult = async (
  params: AdvancedCopyRequest,
): Promise<AdvancedCopyRawResultResponse> => fetcher(makeAdvancedCopyUrl(params));

/**
 * Get the search results of a query.
 *
 * @param {SearchRequestParams} params
 * @returns  {Promise<NewSearchResponse>}
 */
export const getNewSearchResults = async <T extends SearchMode>(
  params: SearchRequestParams<T>,
): Promise<NewSearchResponse> => fetcher(makeNewSearchResultsUrl(params));

/**
 * Get the list of tafsirs.
 *
 * @param {string} language
 * @returns {Promise<TafsirsResponse>}
 */
export const getTafsirs = async (language: string): Promise<TafsirsResponse> =>
  fetcher(makeTafsirsUrl(language), { cacheablePublic: true });

/**
 * Get a chapter's info
 *
 * @param {string} chapterId
 * @param {string} language
 * @param {object} options optional parameters.
 * @param {string | number} options.resourceId filter by resource id or slug.
 * @param {boolean} options.includeResources include resources array in response.
 * @returns {Promise<ChapterInfoResponse>}
 */
export const getChapterInfo = async (
  chapterId: string,
  language: string,
  options?: { resourceId?: string | number; includeResources?: boolean },
): Promise<ChapterInfoResponse> =>
  fetcher(makeChapterInfoUrl(chapterId, language, options), { cacheablePublic: true });

/**
 * Get chapter metadata including suggestions and next/previous summaries.
 *
 * @param {string} chapterId
 * @param {string} language
 * @returns {Promise<ChapterMetadataResponse>}
 */
export const getChapterMetadata = async (
  chapterId: string,
  language: string,
): Promise<ChapterMetadataResponse> =>
  fetcher(makeChapterMetadataUrl(chapterId, language), { cacheablePublic: true });

/**
 * Get a chapter's.
 *
 * @param {string} chapterIdOrSlug
 * @param {string} language
 * @returns {Promise<ChapterInfoResponse>}
 */
export const getChapter = async (
  chapterIdOrSlug: string,
  language: string,
): Promise<ChapterResponse> =>
  fetcher(makeChapterUrl(chapterIdOrSlug, language), { cacheablePublic: true });

/**
 * Get the verses of a specific Juz.
 *
 * @param {string} id the ID of the Juz.
 * @param {string} locale  the locale.
 * @param {string} params the params that we might need to include that differs from the default ones.
 *
 * @returns {Promise<VersesResponse>}
 */
export const getJuzVerses = async (
  id: string,
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher(makeJuzVersesUrl(id, locale, params), { cacheablePublic: true });

/**
 * Get the verses of a specific Rub El Hizb.
 *
 * @param {string} id the ID of the Rub El Hizb.
 * @param {string} locale  the locale.
 * @param {string} params the params that we might need to include that differs from the default ones.
 *
 * @returns {Promise<VersesResponse>}
 */
export const getRubVerses = async (
  id: string,
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher(makeRubVersesUrl(id, locale, params), { cacheablePublic: true });

/**
 * Get the verses of a specific Hizb.
 *
 * @param {string} id the ID of the Hizb.
 * @param {string} locale  the locale.
 * @param {string} params the params that we might need to include that differs from the default ones.
 *
 * @returns {Promise<VersesResponse>}
 */
export const getHizbVerses = async (
  id: string,
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher(makeHizbVersesUrl(id, locale, params), { cacheablePublic: true });

/**
 * Get the verses of a specific page.
 *
 * @param {string} id the ID of the page.
 * @param {string} locale  the locale.
 * @param {string} params the params that we might need to include that differs from the default ones.
 *
 * @returns {Promise<VersesResponse>}
 */
export const getPageVerses = async (
  id: string,
  locale: string,
  params?: Record<string, unknown>,
): Promise<VersesResponse> =>
  fetcher(makePageVersesUrl(id, locale, params), { cacheablePublic: true });

/**
 * Get the footnote details.
 *
 * @param {string} footnoteId the ID of the footnote.
 *
 * @returns {Promise<FootnoteResponse>}
 */
export const getFootnote = async (footnoteId: string): Promise<FootnoteResponse> =>
  fetcher(makeFootnoteUrl(footnoteId), { cacheablePublic: true });

/**
 * Get the footnote details.
 *
 * @param {PagesLookUpRequest} params
 *
 * @returns {Promise<PagesLookUpResponse>}
 */
export const getPagesLookup = async (params: PagesLookUpRequest): Promise<PagesLookUpResponse> =>
  fetcher(makePagesLookupUrl(params), { cacheablePublic: true });

/**
 * Get the chapter id by a slug.
 *
 * @param {string} slug
 * @param {string} locale
 * @returns {Promise<false|string>}
 */
export const getChapterIdBySlug = async (slug: string, locale: string): Promise<false | string> => {
  try {
    const chapterResponse = await getChapter(encodeURI(slug), locale);
    return chapterResponse.chapter.id as string;
  } catch (error) {
    return false;
  }
};

/**
 * Get the Tafsir content of a verse by the tafsir ID.
 *
 * @param {string} tafsirIdOrSlug
 * @param {string} verseKey
 * @param {QuranFont} quranFont
 * @param {MushafLines} mushafLines
 * @returns {Promise<TafsirContentResponse>}
 */
export const getTafsirContent = (
  tafsirIdOrSlug: string,
  verseKey: string,
  quranFont: QuranFont,
  mushafLines: MushafLines,
  locale: string,
): Promise<TafsirContentResponse> => {
  return fetcher(
    makeTafsirContentUrl(tafsirIdOrSlug as string, verseKey, {
      lang: locale,
      quranFont,
      mushafLines,
    }),
    { cacheablePublic: true },
  );
};

/**
 * Get the page number for a specific verse by chapter and verse number.
 * This is used as a fallback when verse data is not already available in memory.
 *
 * @param {string} chapterId the chapter ID
 * @param {number} verseNumber the verse number
 * @param {QuranFont} quranFont the selected Quran font
 * @param {MushafLines} mushafLines the selected mushaf lines
 * @param {AbortSignal} signal optional abort signal for request cancellation
 * @returns {Promise<VersesResponse>}
 */
export const getVersePageNumber = async (
  chapterId: string,
  verseNumber: number,
  quranFont: QuranFont,
  mushafLines: MushafLines,
  signal?: AbortSignal,
): Promise<VersesResponse> => {
  return fetcher<VersesResponse>(
    makeVersesFilterUrl({
      filters: `${chapterId}:${verseNumber}`,
      fields: `page_number`,
      ...getMushafId(quranFont, mushafLines),
    }),
    { signal, cacheablePublic: true },
  );
};

/**
 * Get the Qiraat matrix for a specific verse.
 *
 * @param {string} verseKey - The verse key (e.g., "10:35")
 * @param {Language} language - The language of the Qiraat
 * @returns {Promise<QiraatApiResponse>}
 */
export const getQiraatMatrix = async (
  verseKey: string,
  language: Language,
): Promise<QiraatApiResponse> =>
  fetcher(makeQiraatMatrixUrl(verseKey, language), { cacheablePublic: true });

/**
 * Get the Qiraat junctures count for a specific verse range.
 *
 * @param {{ from: string; to: string }} range - The verse range object with from and to keys
 * @returns {Promise<Record<string, number>>}
 */
export const getQiraatJuncturesCount = async (range: {
  from: string;
  to: string;
}): Promise<Record<string, number>> =>
  fetcher(makeQiraatJuncturesCountUrl(range), { cacheablePublic: true });

/**
 * Get hadiths for a specific ayah (paginated).
 *
 * @param {string} ayahKey - The ayah key (e.g., "96:1")
 * @param {Language} language - The language of the hadiths
 * @param {number} page - Page number for pagination
 * @param {number} limit - Number of hadiths per page
 * @returns {Promise<AyahHadithsResponse>}
 */
export const getAyahHadiths = async (
  ayahKey: string,
  language: Language,
  page = 1,
  limit = 4,
): Promise<AyahHadithsResponse> => {
  const backendResponse = await fetcher<AyahHadithsBackendResponse>(
    makeHadithsByAyahUrl(ayahKey, language, page, limit),
    { cacheablePublic: true },
  );

  return transformHadithResponse(backendResponse, language);
};

/**
 * Get hadith count within a verse range.
 *
 * @param {{ from: string; to: string }} range - The verse range object with from and to keys
 * @param {Language} language - The language of the hadiths
 * @returns {Promise<HadithCountResponse>}
 */
export const getHadithCountWithinRange = async (
  range: { from: string; to: string },
  language: Language,
): Promise<HadithCountResponse> =>
  fetcher(makeHadithCountWithinRangeUrl(range.from, range.to, language), {
    cacheablePublic: true,
  });

/**
 * Get layered translation data for a specific verse.
 *
 * @param {string} verseKey - The verse key (e.g., "67:1")
 * @param {Language} language - Preferred language
 * @param {number} [resourceId] - Optional specific layered translation resource ID
 * @returns {Promise<LayeredTranslationApiResponse>}
 */
export const getLayeredTranslationByVerse = async (
  verseKey: string,
  language: Language,
  resourceId?: number,
): Promise<LayeredTranslationApiResponse> =>
  fetcher(makeLayeredTranslationByVerseUrl(verseKey, language, resourceId), {
    cacheablePublic: true,
  });

/**
 * Get layered translation count for a verse range.
 *
 * @param {{ from: string; to: string }} range - Verse range
 * @param {Language} language - Preferred language
 * @param {number} [resourceId] - Optional specific layered translation resource ID
 * @returns {Promise<Record<string, number>>}
 */
export const getLayeredTranslationCountWithinRange = async (
  range: { from: string; to: string },
  language: Language,
  resourceId?: number,
): Promise<Record<string, number>> =>
  fetcher(makeLayeredTranslationCountWithinRangeUrl(range, language, resourceId), {
    cacheablePublic: true,
  });
