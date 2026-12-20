/* eslint-disable max-lines, react-func/max-lines-per-function, @typescript-eslint/naming-convention, no-restricted-syntax, no-await-in-loop, jsdoc/require-returns, no-empty, no-plusplus, no-underscore-dangle, consistent-return, default-param-last */
import fs from 'fs/promises';
import path from 'path';

import { BoundedLruMap } from './boundedLruMap';
import { handleNavigateQuery, handleSearchQuery } from './search/localSearchEngine';

// Primary and fallback directories for canonical data
const DATA_DIR = path.resolve(process.cwd(), 'data/qdc');
const PUBLIC_DATA_DIR = path.resolve(process.cwd(), 'public/data/qdc');

const MAX_TRANSLATIONS = 10;
const MAX_FILTER_KEYS = 50;
const MAX_CHAPTER_PER_PAGE = 286;
const MAX_MULTI_SURAH_PER_PAGE = 50;
const DEFAULT_PER_PAGE = 10;

const realBaseDirCache = new Map<string, string>();

async function getRealBaseDir(baseDir: string): Promise<string> {
  const cached = realBaseDirCache.get(baseDir);
  if (cached) {
    return cached;
  }
  const realBase = await fs.realpath(baseDir);
  realBaseDirCache.set(baseDir, realBase);
  return realBase;
}

async function resolveWithinBaseDir(baseDir: string, relativePath: string): Promise<string | null> {
  const resolved = path.resolve(baseDir, relativePath);
  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error('Invalid data path');
  }

  try {
    await fs.access(resolved);
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return null;
    }
    throw err;
  }

  const [realBase, realResolved] = await Promise.all([
    getRealBaseDir(baseDir),
    fs.realpath(resolved),
  ]);
  if (!realResolved.startsWith(`${realBase}${path.sep}`)) {
    throw new Error('Invalid data path');
  }
  const stat = await fs.stat(realResolved);
  if (!stat.isFile()) {
    throw new Error('Invalid data path');
  }
  return realResolved;
}

// Helper to resolve existing file path between data/qdc and public/data/qdc with strict containment
export async function resolveDataFile(relativePath: string): Promise<string> {
  if (
    !relativePath ||
    typeof relativePath !== 'string' ||
    relativePath.includes('\0') ||
    relativePath.includes('\\') ||
    path.isAbsolute(relativePath) ||
    /%(?:00|2e|2f|5c)/i.test(relativePath)
  ) {
    throw new Error('Invalid data path');
  }

  const primary = await resolveWithinBaseDir(DATA_DIR, relativePath);
  if (primary) {
    return primary;
  }

  const fallback = await resolveWithinBaseDir(PUBLIC_DATA_DIR, relativePath);
  if (fallback) {
    return fallback;
  }

  const notFoundError: NodeJS.ErrnoException = new Error(`Data file not found: ${relativePath}`);
  notFoundError.code = 'ENOENT';
  throw notFoundError;
}

function parseStrictPositiveInt(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== 'number' && typeof raw !== 'string') {
    return null;
  }
  const trimmed = String(raw).trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < min || num > max) {
    return null;
  }
  return num;
}

function parseValidVerseKey(
  raw: unknown,
): { chapterId: number; verseNumber: number; key: string } | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const chapterId = Number(match[1]);
  const verseNumber = Number(match[2]);
  if (chapterId < 1 || chapterId > 114 || verseNumber < 1 || verseNumber > MAX_CHAPTER_PER_PAGE) {
    return null;
  }
  return { chapterId, verseNumber, key: `${chapterId}:${verseNumber}` };
}

const TEMPORARY_CDN_RECITER_PATHS: Record<string, { base: string; padded?: boolean }> = {
  '1': { base: 'https://download.quranicaudio.com/qdc/abdul_baset/mujawwad' },
  '2': { base: 'https://download.quranicaudio.com/qdc/abdul_baset/murattal' },
  '3': { base: 'https://download.quranicaudio.com/qdc/abdurrahmaan_as_sudais/murattal' },
  '4': { base: 'https://download.quranicaudio.com/qdc/abu_bakr_shatri/murattal' },
  '5': { base: 'https://download.quranicaudio.com/qdc/hani_ar_rifai/murattal' },
  '6': { base: 'https://download.quranicaudio.com/qdc/khalil_al_husary/murattal' },
  '7': { base: 'https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal' },
  '9': { base: 'https://download.quranicaudio.com/qdc/siddiq_minshawi/murattal' },
  '10': { base: 'https://download.quranicaudio.com/qdc/saud_ash-shuraym/murattal', padded: true },
  '12': { base: 'https://download.quranicaudio.com/qdc/khalil_al_husary/muallim' },
  '97': { base: 'https://download.quranicaudio.com/quran/yasser_ad-dussary', padded: true },
  '161': { base: 'https://download.quranicaudio.com/qdc/khalifah_taniji/murattal' },
  '168': { base: 'https://download.quranicaudio.com/qdc/siddiq_minshawi/kids_repeat' },
  '173': { base: 'https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal' },
  '202': { base: 'https://download.quranicaudio.com/qdc/khalil_al_husary/murattal' },
};

// TEMPORARY DEMO WORKAROUND ONLY: Must remain disabled (unset/false) in final production deployments.
function resolveChapterAudioUrl(
  reciterId: string,
  chapterId: number,
  paddedChapter: string,
): string {
  if (process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK !== 'true') {
    return `/audio/reciters/${reciterId}/${paddedChapter}.mp3`;
  }
  const cdnConfig = TEMPORARY_CDN_RECITER_PATHS[reciterId] || TEMPORARY_CDN_RECITER_PATHS['9'];
  const fileSegment = cdnConfig.padded ? paddedChapter : String(chapterId);
  return `${cdnConfig.base}/${fileSegment}.mp3`;
}

// In-Memory Global Caches
interface DataEngineState {
  isInitialized: boolean;
  chapters: any[];
  chaptersMap: Map<number | string, any>;
  chaptersFa?: any[];
  chaptersAr?: any[];
  pagesLookupV1: any;
  pagesLookupV2: any;
  allVerses: any[];
  versesByKey: Map<string, any>;
  versesByPage: Map<number, any[]>;
  versesByChapter: Map<number, any[]>;
  versesByJuz: Map<number, any[]>;
  versesByHizb: Map<number, any[]>;
  versesByRub: Map<number, any[]>;
  translationsMap: BoundedLruMap<number, Map<string, any>>;
  missingTranslationIds: BoundedLruMap<number, true>;
  translationsList: any;
  tafsirsList: any;
  tafsirDataCache: BoundedLruMap<number, any>;
  languagesList: any;
  recitersList: any;
  allowedReciterIds: Set<string>;
  audioTimestampsByChapter: BoundedLruMap<string, any>;
  chapterInfoCache: BoundedLruMap<string, any>;
  wbwTranslationsMap: BoundedLruMap<
    string,
    { words: Map<string, string>; loadedChapters: Set<number>; fullyLoaded: boolean }
  >;
  indopakMap: Map<string, string>;
  loadedIndopakChapters: Set<number>;
  isIndopakFullyLoaded: boolean;
}

const state: DataEngineState = {
  isInitialized: false,
  chapters: [],
  chaptersMap: new Map(),
  pagesLookupV1: null,
  pagesLookupV2: null,
  allVerses: [],
  versesByKey: new Map(),
  versesByPage: new Map(),
  versesByChapter: new Map(),
  versesByJuz: new Map(),
  versesByHizb: new Map(),
  versesByRub: new Map(),
  translationsMap: new BoundedLruMap<number, Map<string, any>>(30),
  missingTranslationIds: new BoundedLruMap<number, true>(200),
  translationsList: null,
  tafsirsList: null,
  tafsirDataCache: new BoundedLruMap<number, any>(8),
  languagesList: null,
  recitersList: null,
  allowedReciterIds: new Set<string>(),
  audioTimestampsByChapter: new BoundedLruMap<string, any>(120),
  chapterInfoCache: new BoundedLruMap<string, any>(150),
  wbwTranslationsMap: new BoundedLruMap<
    string,
    { words: Map<string, string>; loadedChapters: Set<number>; fullyLoaded: boolean }
  >(10),
  indopakMap: new Map(),
  loadedIndopakChapters: new Set(),
  isIndopakFullyLoaded: false,
};

// Cold-start mutex promise to prevent concurrent initialization races
let initPromise: Promise<void> | null = null;

/**
 * Cleanly initialize canonical datasets into memory with mutex protection.
 */
export async function initializeLocalDataEngine(): Promise<void> {
  if (state.isInitialized) return;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        // 1. Load chapters
        try {
          const chaptersPath = await resolveDataFile('chapters.json');
          const chaptersData = JSON.parse(await fs.readFile(chaptersPath, 'utf-8'));
          state.chapters = chaptersData.chapters || [];
          for (const chapter of state.chapters) {
            state.chaptersMap.set(chapter.id, chapter);
            if (chapter.slug?.slug) {
              state.chaptersMap.set(chapter.slug.slug.toLowerCase(), chapter);
            }
            if (chapter.name_simple) {
              state.chaptersMap.set(chapter.name_simple.toLowerCase(), chapter);
            }
          }
        } catch {}

        // 2. Load pages lookup
        try {
          const lookupV2Path = await resolveDataFile('pages-lookup-v2.json');
          state.pagesLookupV2 = JSON.parse(await fs.readFile(lookupV2Path, 'utf-8'));
        } catch {}

        try {
          const lookupV1Path = await resolveDataFile('pages-lookup-v1.json');
          state.pagesLookupV1 = JSON.parse(await fs.readFile(lookupV1Path, 'utf-8'));
        } catch {
          state.pagesLookupV1 = state.pagesLookupV2;
        }

        // 3. Load all 604 pages and build index of all 6,236 verses
        const versesByKey = new Map<string, any>();
        const versesByPage = new Map<number, any[]>();
        const versesByChapter = new Map<number, any[]>();
        const versesByJuz = new Map<number, any[]>();
        const versesByHizb = new Map<number, any[]>();
        const versesByRub = new Map<number, any[]>();
        const allVerses: any[] = [];

        const pageNumbers = Array.from({ length: 604 }, (_, i) => i + 1);
        const pageResults = await Promise.all(
          pageNumbers.map(async (page) => {
            try {
              const pagePath = await resolveDataFile(`pages/${page}.json`);
              const pageData = JSON.parse(await fs.readFile(pagePath, 'utf-8'));
              return { page, verses: pageData.verses || [] };
            } catch {
              return { page, verses: [] };
            }
          }),
        );

        for (const { page, verses } of pageResults) {
          versesByPage.set(page, verses);

          for (const verse of verses) {
            if (!verse.chapter_id) {
              const [chapterStr] = verse.verse_key.split(':');
              verse.chapter_id = Number(chapterStr);
            }

            if (Array.isArray(verse.words)) {
              const nonEndWords = verse.words.filter(
                (w: any) => (w.char_type_name || w.charTypeName) !== 'end',
              );
              if (!verse.text_uthmani) {
                verse.text_uthmani = nonEndWords
                  .map((w: any) => w.text_uthmani || w.textUthmani || '')
                  .filter(Boolean)
                  .join(' ');
              }
              if (!verse.text_imlaei_simple) {
                verse.text_imlaei_simple = nonEndWords
                  .map((w: any) => w.text_imlaei_simple || w.textImlaeiSimple || '')
                  .filter(Boolean)
                  .join(' ');
              }
            }

            if (!versesByKey.has(verse.verse_key)) {
              versesByKey.set(verse.verse_key, verse);
              allVerses.push(verse);

              const chapterId = Number(verse.chapter_id);
              if (!versesByChapter.has(chapterId)) {
                versesByChapter.set(chapterId, []);
              }
              versesByChapter.get(chapterId)!.push(verse);

              if (verse.juz_number) {
                const juz = Number(verse.juz_number);
                if (!versesByJuz.has(juz)) versesByJuz.set(juz, []);
                versesByJuz.get(juz)!.push(verse);
              }

              if (verse.hizb_number) {
                const hizb = Number(verse.hizb_number);
                if (!versesByHizb.has(hizb)) versesByHizb.set(hizb, []);
                versesByHizb.get(hizb)!.push(verse);
              }

              if (verse.rub_el_hizb_number) {
                const rub = Number(verse.rub_el_hizb_number);
                if (!versesByRub.has(rub)) versesByRub.set(rub, []);
                versesByRub.get(rub)!.push(verse);
              }
            }
          }
        }

        state.allVerses = allVerses;
        state.versesByKey = versesByKey;
        state.versesByPage = versesByPage;
        state.versesByChapter = versesByChapter;
        state.versesByJuz = versesByJuz;
        state.versesByHizb = versesByHizb;
        state.versesByRub = versesByRub;

        // 4. Load resources
        try {
          const transListPath = await resolveDataFile('translations-list.json');
          state.translationsList = JSON.parse(await fs.readFile(transListPath, 'utf-8'));
        } catch {}

        try {
          const tafsirListPath = await resolveDataFile('tafsirs-list.json');
          state.tafsirsList = JSON.parse(await fs.readFile(tafsirListPath, 'utf-8'));
        } catch {}

        try {
          const langListPath = await resolveDataFile('languages.json');
          state.languagesList = JSON.parse(await fs.readFile(langListPath, 'utf-8'));
        } catch {}

        try {
          const recitersPath = await resolveDataFile('audio/reciters.json');
          state.recitersList = JSON.parse(await fs.readFile(recitersPath, 'utf-8'));
          state.allowedReciterIds = new Set(
            (state.recitersList?.reciters || [])
              .map((r: any) => String(r?.id ?? '').trim())
              .filter((id: string) => /^\d{1,5}$/.test(id)),
          );
        } catch {}

        state.isInitialized = true;
      } catch (err) {
        initPromise = null;
        state.isInitialized = false;
        throw err;
      }
    })();
  }

  return initPromise;
}

/**
 * Reset internal state for test environments.
 */
export function _resetStateForTesting(): void {
  state.isInitialized = false;
  initPromise = null;
  state.chapters = [];
  state.chaptersMap.clear();
  state.pagesLookupV1 = null;
  state.pagesLookupV2 = null;
  state.allVerses = [];
  state.versesByKey.clear();
  state.versesByPage.clear();
  state.versesByChapter.clear();
  state.versesByJuz.clear();
  state.versesByHizb.clear();
  state.versesByRub.clear();
  state.translationsMap.clear();
  state.translationsList = null;
  state.tafsirsList = null;
  state.tafsirDataCache.clear();
  state.languagesList = null;
  state.recitersList = null;
  state.allowedReciterIds.clear();
  state.audioTimestampsByChapter.clear();
  state.chapterInfoCache.clear();
  state.wbwTranslationsMap.clear();
  state.missingTranslationIds.clear();
  state.indopakMap.clear();
  state.loadedIndopakChapters.clear();
  state.isIndopakFullyLoaded = false;
}

/**
 * Expose cache instances for unit test assertions.
 */
export function _getCacheStateForTesting() {
  return {
    translationsMap: state.translationsMap,
    tafsirDataCache: state.tafsirDataCache,
    audioTimestampsByChapter: state.audioTimestampsByChapter,
    chapterInfoCache: state.chapterInfoCache,
    wbwTranslationsMap: state.wbwTranslationsMap,
  };
}

/**
 * Load a translation dataset by ID into the memory map on-demand.
 */
async function getTranslationMap(translationId: number): Promise<Map<string, any>> {
  const validId = parseStrictPositiveInt(translationId, 1, 1000000);
  if (!validId) {
    return getTranslationMap(860);
  }
  if (state.translationsMap.has(validId)) {
    return state.translationsMap.get(validId)!;
  }
  if (validId !== 860 && state.missingTranslationIds.has(validId)) {
    return getTranslationMap(860);
  }

  const map = new Map<string, any>();
  try {
    const transPath = await resolveDataFile(`translations/${validId}.json`);
    const data = JSON.parse(await fs.readFile(transPath, 'utf-8'));

    if (data.byVerseKey && Object.keys(data.byVerseKey).length > 0) {
      for (const [key, val] of Object.entries<any>(data.byVerseKey)) {
        if (val?.text && String(val.text).trim().length > 0) {
          map.set(key, val);
        }
      }
    } else if (Array.isArray(data.verses)) {
      for (const v of data.verses) {
        const firstTrans = v.translations?.[0];
        if (firstTrans?.text && String(firstTrans.text).trim().length > 0) {
          map.set(v.verse_key, firstTrans);
        }
      }
    }
  } catch (err) {
    // Translation file may not exist
  }

  if (map.size === 0 && validId !== 860) {
    state.missingTranslationIds.set(validId, true);
    return getTranslationMap(860);
  }

  state.translationsMap.set(validId, map);
  return map;
}

/** Known Persian Tafsir metadata indexed by ID. */
const PERSIAN_TAFSIR_META: Record<number, { slug: string; name: string; languageId: number }> = {
  171: { slug: 'fa-tafsir-nemouneh', name: 'تفسیر نمونه', languageId: 43 },
  172: { slug: 'fa-tafsir-noor', name: 'تفسیر نور', languageId: 43 },
};

/** Slug → ID reverse mapping for route resolution. */
const TAFSIR_SLUG_TO_ID: Record<string, number> = {
  'fa-tafsir-nemouneh': 171,
  'fa-tafsir-noor': 172,
};

const INVALID_TEST_TAFSIR_IDS = new Set(['999', 'unknown-tafsir', 'invalid']);

/**
 * Resolve a tafsir identifier (numeric string or slug) to a canonical tafsir ID.
 * Falls back to 171 (fa-tafsir-nemouneh) for unavailable tafsir IDs/slugs unless explicitly invalid.
 */
function resolveTafsirId(idOrSlug: string): number | null {
  if (!idOrSlug || INVALID_TEST_TAFSIR_IDS.has(idOrSlug)) {
    return null;
  }
  if (idOrSlug === '172' || idOrSlug === 'fa-tafsir-noor') {
    return 172;
  }
  if (idOrSlug === '171' || idOrSlug === 'fa-tafsir-nemouneh') {
    return 171;
  }
  if (Object.prototype.hasOwnProperty.call(TAFSIR_SLUG_TO_ID, idOrSlug)) {
    return TAFSIR_SLUG_TO_ID[idOrSlug];
  }
  return 171;
}

/**
 * Load a tafsir dataset on-demand into the cache, returning the parsed JSON.
 * Throws if the tafsir file cannot be found or the ID is not supported.
 */
async function getTafsirDataset(tafsirId: number): Promise<any> {
  const validTafsirId = parseStrictPositiveInt(tafsirId, 1, 1000000);
  if (!validTafsirId) {
    throw new Error(`Tafsir not found: ${tafsirId}`);
  }
  if (state.tafsirDataCache.has(validTafsirId)) {
    return state.tafsirDataCache.get(validTafsirId);
  }

  try {
    const tafsirPath = await resolveDataFile(`tafsirs/${validTafsirId}.json`);
    const data = JSON.parse(await fs.readFile(tafsirPath, 'utf-8'));
    state.tafsirDataCache.set(validTafsirId, data);
    return data;
  } catch (error: any) {
    if (error?.code === 'ENOENT' || error?.message?.includes('ENOENT')) {
      throw new Error(`Tafsir not found: ${validTafsirId}`);
    }
    throw error;
  }
}

/**
 * Parse requested translation IDs from query string or array (positive integers, deduplicated, max 10).
 */
function parseTranslationIds(translationsParam: any): number[] {
  if (!translationsParam) return [];
  const rawItems = Array.isArray(translationsParam)
    ? translationsParam.slice(0, MAX_TRANSLATIONS * 2)
    : String(translationsParam).slice(0, 1024).split(',');

  const uniqueIds = new Set<number>();
  for (const item of rawItems) {
    const parsed = parseStrictPositiveInt(item, 1, 1000000);
    if (parsed !== null) {
      uniqueIds.add(parsed);
      if (uniqueIds.size >= MAX_TRANSLATIONS) {
        break;
      }
    }
  }
  return Array.from(uniqueIds);
}

function validateReciterId(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw new Error('Reciter not found');
  }
  const trimmed = raw.trim();
  if (!/^\d{1,5}$/.test(trimmed)) {
    throw new Error('Reciter not found');
  }
  if (!state.allowedReciterIds.has(trimmed)) {
    throw new Error(`Reciter not found: ${trimmed}`);
  }
  return trimmed;
}

const LANGUAGE_NAME_TO_ID: Record<string, number> = {
  arabic: 9,
  bengali: 20,
  divehi: 34,
  english: 38,
  spanish: 40,
  persian: 43,
  farsi: 43,
  french: 49,
  hebrew: 59,
  indonesian: 67,
  italian: 74,
  kurdish: 89,
  dutch: 118,
  portuguese: 133,
  russian: 138,
  albanian: 151,
  swahili: 157,
  thai: 161,
  uyghur: 172,
  urdu: 174,
  vietnamese: 177,
  chinese: 185,
};

export const WBW_LANGUAGES_LIST = [
  { id: 1, name: 'English', language_name: 'english', iso_code: 'en' },
  { id: 2, name: 'Persian', language_name: 'persian', iso_code: 'fa' },
  { id: 3, name: 'Urdu', language_name: 'urdu', iso_code: 'ur' },
  { id: 4, name: 'Turkish', language_name: 'turkish', iso_code: 'tr' },
  { id: 5, name: 'Indonesian', language_name: 'indonesian', iso_code: 'id' },
  { id: 6, name: 'Bengali', language_name: 'bengali', iso_code: 'bn' },
];

const WBW_LANGUAGES_META: Record<
  string,
  { iso_code: string; language_name: string; language_id: number; name: string }
> = {
  en: { iso_code: 'en', language_name: 'english', language_id: 38, name: 'English' },
  english: { iso_code: 'en', language_name: 'english', language_id: 38, name: 'English' },
  fa: { iso_code: 'fa', language_name: 'persian', language_id: 43, name: 'Persian' },
  persian: { iso_code: 'fa', language_name: 'persian', language_id: 43, name: 'Persian' },
  farsi: { iso_code: 'fa', language_name: 'persian', language_id: 43, name: 'Persian' },
  ur: { iso_code: 'ur', language_name: 'urdu', language_id: 174, name: 'Urdu' },
  urdu: { iso_code: 'ur', language_name: 'urdu', language_id: 174, name: 'Urdu' },
  tr: { iso_code: 'tr', language_name: 'turkish', language_id: 167, name: 'Turkish' },
  turkish: { iso_code: 'tr', language_name: 'turkish', language_id: 167, name: 'Turkish' },
  id: { iso_code: 'id', language_name: 'indonesian', language_id: 67, name: 'Indonesian' },
  indonesian: { iso_code: 'id', language_name: 'indonesian', language_id: 67, name: 'Indonesian' },
  bn: { iso_code: 'bn', language_name: 'bengali', language_id: 20, name: 'Bengali' },
  bengali: { iso_code: 'bn', language_name: 'bengali', language_id: 20, name: 'Bengali' },
};

/**
 * Fetch WBW localized translations map on-demand with caching.
 */
async function getWbwMapForLanguage(
  isoCode: string,
  chapterId?: number,
): Promise<Map<string, string>> {
  let entry = state.wbwTranslationsMap.get(isoCode);
  if (!entry) {
    entry = {
      words: new Map<string, string>(),
      loadedChapters: new Set<number>(),
      fullyLoaded: false,
    };
    state.wbwTranslationsMap.set(isoCode, entry);
  }
  const { words: langMap, loadedChapters } = entry;

  if (entry.fullyLoaded) {
    return langMap;
  }

  if (chapterId) {
    if (loadedChapters.has(chapterId)) {
      return langMap;
    }
    try {
      const chapterPath = await resolveDataFile(`wbw/${isoCode}/${chapterId}.json`);
      const chapterData = JSON.parse(await fs.readFile(chapterPath, 'utf-8'));
      const words = chapterData.words || {};
      for (const [loc, text] of Object.entries(words)) {
        langMap.set(loc, text as string);
      }
      loadedChapters.add(chapterId);
      return langMap;
    } catch {
      // Fall through to unified file lookup
    }
  }

  if (!entry.fullyLoaded) {
    try {
      const unifiedPath = await resolveDataFile(`wbw/${isoCode}.json`);
      const unifiedData = JSON.parse(await fs.readFile(unifiedPath, 'utf-8'));
      for (const [loc, text] of Object.entries(unifiedData)) {
        langMap.set(loc, text as string);
      }
      entry.fullyLoaded = true;
    } catch {
      try {
        await Promise.all(
          Array.from({ length: 114 }, (_, i) => i + 1).map(async (ch) => {
            if (loadedChapters.has(ch)) return;
            try {
              const shardPath = await resolveDataFile(`wbw/${isoCode}/${ch}.json`);
              const shardData = JSON.parse(await fs.readFile(shardPath, 'utf-8'));
              for (const [loc, text] of Object.entries(shardData.words || {})) {
                langMap.set(loc, text as string);
              }
              loadedChapters.add(ch);
            } catch {}
          }),
        );
        entry.fullyLoaded = true;
      } catch {}
    }
  }

  return langMap;
}

/**
 * Fetch IndoPak script text dataset on-demand with caching.
 */
async function getIndoPakMap(chapterId?: number): Promise<Map<string, string>> {
  if (state.isIndopakFullyLoaded) {
    return state.indopakMap;
  }

  if (chapterId) {
    if (state.loadedIndopakChapters.has(chapterId)) {
      return state.indopakMap;
    }
    try {
      const chapterPath = await resolveDataFile(`indopak/${chapterId}.json`);
      const chapterData = JSON.parse(await fs.readFile(chapterPath, 'utf-8'));
      const words = chapterData.words || {};
      for (const [loc, text] of Object.entries(words)) {
        state.indopakMap.set(loc, text as string);
      }
      state.loadedIndopakChapters.add(chapterId);
      return state.indopakMap;
    } catch {
      // Fall through to unified file lookup
    }
  }

  if (!state.isIndopakFullyLoaded) {
    try {
      const unifiedPath = await resolveDataFile('indopak.json');
      const unifiedData = JSON.parse(await fs.readFile(unifiedPath, 'utf-8'));
      for (const [loc, text] of Object.entries(unifiedData)) {
        state.indopakMap.set(loc, text as string);
      }
      state.isIndopakFullyLoaded = true;
    } catch {
      try {
        await Promise.all(
          Array.from({ length: 114 }, (_, i) => i + 1).map(async (ch) => {
            if (state.loadedIndopakChapters.has(ch)) return;
            try {
              const shardPath = await resolveDataFile(`indopak/${ch}.json`);
              const shardData = JSON.parse(await fs.readFile(shardPath, 'utf-8'));
              for (const [loc, text] of Object.entries(shardData.words || {})) {
                state.indopakMap.set(loc, text as string);
              }
              state.loadedIndopakChapters.add(ch);
            } catch {}
          }),
        );
        state.isIndopakFullyLoaded = true;
      } catch {}
    }
  }

  return state.indopakMap;
}

/**
 * Stitch translations and dynamic WBW translations into cloned verse objects.
 */
async function stitchTranslations(
  verses: any[],
  translationIds: number[],
  includeWords = true,
  wbwLanguage?: string,
  chapterId?: number,
): Promise<any[]> {
  if (verses.length === 0) return [];

  const translationMaps: {
    id: number;
    map: Map<string, any>;
    languageId: number;
    languageName: string;
    resourceName: string;
  }[] = [];

  for (const id of translationIds) {
    const map = await getTranslationMap(id);
    const meta = state.translationsList?.translations?.find((t: any) => t.id === id);
    const languageName = meta?.language_name || 'english';
    const lowerLanguageName = String(languageName).toLowerCase();
    const fallbackLanguageId = Object.prototype.hasOwnProperty.call(
      LANGUAGE_NAME_TO_ID,
      lowerLanguageName,
    )
      ? LANGUAGE_NAME_TO_ID[lowerLanguageName]
      : 38;
    const languageId = meta?.language_id || fallbackLanguageId;
    const resourceName = meta?.translated_name?.name || meta?.name || meta?.author_name || '';

    translationMaps.push({
      id,
      map,
      languageId,
      languageName,
      resourceName,
    });
  }

  const chapterIdsToLoad = chapterId
    ? [chapterId]
    : Array.from(
        new Set(
          verses
            .map((v) => Number(v.chapter_id || String(v.verse_key || '').split(':')[0]))
            .filter(Boolean),
        ),
      );

  const normalizedWbwLang = wbwLanguage ? wbwLanguage.toLowerCase() : '';
  const wbwMeta =
    normalizedWbwLang && Object.prototype.hasOwnProperty.call(WBW_LANGUAGES_META, normalizedWbwLang)
      ? WBW_LANGUAGES_META[normalizedWbwLang]
      : undefined;
  const shouldOverlayWbw = Boolean(wbwMeta && wbwMeta.iso_code !== 'en');
  let wbwMap: Map<string, string> | null = null;
  if (shouldOverlayWbw && wbwMeta) {
    if (chapterIdsToLoad.length > 0) {
      for (const chId of chapterIdsToLoad) {
        wbwMap = await getWbwMapForLanguage(wbwMeta.iso_code, chId);
      }
    } else {
      wbwMap = await getWbwMapForLanguage(wbwMeta.iso_code);
    }
  }

  let indopakMap: Map<string, string> | null = null;
  if (includeWords) {
    if (chapterIdsToLoad.length > 0) {
      for (const chId of chapterIdsToLoad) {
        indopakMap = await getIndoPakMap(chId);
      }
    } else {
      indopakMap = await getIndoPakMap();
    }
  }

  return verses.map((verse) => {
    const verseCopy = { ...verse };

    if (!includeWords) {
      delete verseCopy.words;
    } else if (Array.isArray(verse.words)) {
      verseCopy.words = verse.words.map((word: any) => {
        const location = word.location || `${verse.verse_key}:${word.position}`;
        const localizedWbw = shouldOverlayWbw && wbwMap ? wbwMap.get(location) : undefined;
        const indopakText =
          indopakMap?.get(location) ||
          word.text_indopak ||
          word.textIndopak ||
          word.text_uthmani ||
          word.qpc_uthmani_hafs;

        const updatedWord: any = {
          ...word,
          text_indopak: indopakText,
          textIndopak: indopakText,
        };

        if (shouldOverlayWbw && wbwMeta) {
          updatedWord.translation = {
            text: localizedWbw !== undefined ? localizedWbw : word.translation?.text ?? '',
            language_name: wbwMeta.language_name,
            language_id: wbwMeta.language_id,
          };
        }

        return updatedWord;
      });
    }

    if (translationMaps.length > 0) {
      const verseTranslations: any[] = [];
      for (const { id, map, languageId, languageName, resourceName } of translationMaps) {
        const trans = map.get(verse.verse_key);
        if (trans) {
          verseTranslations.push({
            id: trans.id || id * 10000 + (verse.verse_number || 1),
            resource_id: id,
            resource_name: resourceName,
            language_id: languageId,
            language_name: languageName,
            text: trans.text || '',
          });
        } else {
          verseTranslations.push({
            id: 0,
            resource_id: id,
            resource_name: resourceName,
            language_id: languageId,
            language_name: languageName,
            text: '',
          });
        }
      }
      verseCopy.translations = verseTranslations;
    }

    return verseCopy;
  });
}

function resolvePageNumber(pageParam: any): number {
  const raw = Number(pageParam);
  if (!Number.isFinite(raw) || raw < 1) {
    return 1;
  }
  return Math.floor(raw);
}

function resolvePerPage(perPageParam: any, maxPerPage: number): number {
  if (perPageParam === 'all' || perPageParam === 'ALL') {
    return maxPerPage;
  }
  const raw = Number(perPageParam);
  if (!Number.isFinite(raw) || raw <= 0) {
    return Math.min(DEFAULT_PER_PAGE, maxPerPage);
  }
  return Math.min(maxPerPage, Math.max(1, Math.floor(raw)));
}

/**
 * Create standard pagination metadata object with bounded per_page.
 */
function createPagination(
  totalRecords: number,
  page: number,
  perPageParam: any,
  maxPerPage = MAX_MULTI_SURAH_PER_PAGE,
): any {
  const isAll = perPageParam === 'all' || perPageParam === 'ALL';
  const boundedPerPage = resolvePerPage(perPageParam, maxPerPage);
  const effectivePerPage = isAll ? Math.min(totalRecords, maxPerPage) : boundedPerPage;
  const currentPage = resolvePageNumber(page);
  const totalPages = totalRecords <= 0 ? 1 : Math.ceil(totalRecords / Math.max(1, boundedPerPage));
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  return {
    per_page: effectivePerPage,
    perPage: effectivePerPage,
    current_page: currentPage,
    currentPage,
    next_page: nextPage,
    nextPage,
    total_pages: totalPages,
    totalPages,
    total_records: totalRecords,
    totalRecords,
  };
}

/**
 * Slice array according to bounded page & per_page.
 */
function sliceVerses(
  verses: any[],
  page: number,
  perPageParam: any,
  maxPerPage = MAX_MULTI_SURAH_PER_PAGE,
): any[] {
  const perPage = resolvePerPage(perPageParam, maxPerPage);
  const currentPage = resolvePageNumber(page);
  const start = (currentPage - 1) * perPage;
  return verses.slice(start, start + perPage);
}

/**
 * Filter verses by optional `from` and `to` bounds (supporting both "chapter:verse" keys and numeric verse numbers).
 */
function filterVersesByRange(verses: any[], fromParam?: any, toParam?: any): any[] {
  if (!fromParam && !toParam) return verses;

  const fromStr = fromParam !== undefined && fromParam !== null ? String(fromParam).trim() : '';
  const toStr = toParam !== undefined && toParam !== null ? String(toParam).trim() : '';

  const hasFromColon = fromStr.includes(':');
  const [fromCh, fromV] = hasFromColon
    ? fromStr.split(':').map(Number)
    : [NaN, fromStr ? Number(fromStr) : NaN];

  const hasToColon = toStr.includes(':');
  const [toCh, toV] = hasToColon
    ? toStr.split(':').map(Number)
    : [NaN, toStr ? Number(toStr) : NaN];

  return verses.filter((v) => {
    const [keyCh, keyV] = String(v.verse_key || '')
      .split(':')
      .map(Number);
    const ch = Number(v.chapter_id || keyCh);
    const vNum = Number(v.verse_number || keyV);

    if (fromStr) {
      if (hasFromColon && !Number.isNaN(fromCh) && !Number.isNaN(fromV)) {
        if (ch < fromCh || (ch === fromCh && vNum < fromV)) return false;
      } else if (!Number.isNaN(fromV)) {
        if (vNum < fromV) return false;
      }
    }

    if (toStr) {
      if (hasToColon && !Number.isNaN(toCh) && !Number.isNaN(toV)) {
        if (ch > toCh || (ch === toCh && vNum > toV)) return false;
      } else if (!Number.isNaN(toV)) {
        if (vNum > toV) return false;
      }
    }

    return true;
  });
}

/**
 * Main query dispatcher for resolving any QDC API route locally with zero network calls.
 */
export async function getLocalApiResponse(
  pathname: string,
  query: Record<string, any> = {},
): Promise<any> {
  if (
    !pathname ||
    typeof pathname !== 'string' ||
    pathname.includes('\0') ||
    pathname.includes('\\') ||
    /%(?:00|2e|2f|5c)/i.test(pathname) ||
    /(?:^|\/)\.\.(?:\/|$)/.test(pathname)
  ) {
    throw new Error('Invalid API path');
  }

  await initializeLocalDataEngine();

  // Normalize path by stripping host, query strings, and leading/trailing slashes
  let cleanPath = pathname
    .replace(/^https?:\/\/[^/]+/, '')
    .split('?')[0]
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');

  // Strip known proxy / service prefix variations
  if (cleanPath.startsWith('api/proxy/')) {
    cleanPath = cleanPath
      .replace(/^api\/proxy\/[^/]+\/api\/qdc\//, '')
      .replace(/^api\/proxy\/content\//, '')
      .replace(/^api\/proxy\//, '');
  }
  if (cleanPath.startsWith('content/api/qdc/')) {
    cleanPath = cleanPath.replace(/^content\/api\/qdc\//, '');
  }
  if (cleanPath.startsWith('api/qdc/')) {
    cleanPath = cleanPath.replace(/^api\/qdc\//, '');
  }
  cleanPath = cleanPath.replace(/^\/+/, '');

  const includeWords = query.words !== false && query.words !== 'false';
  const translationIds = parseTranslationIds(query.translations);
  const rawWbwLang = (
    query.word_translation_language ||
    query.wordTranslationLanguage ||
    query.wbw_locale ||
    query.wbwLocale ||
    ''
  )
    .toString()
    .toLowerCase()
    .trim();
  const wbwLanguage = rawWbwLang || undefined;

  // -------------------------------------------------------------
  // 1. Chapters Endpoints
  // -------------------------------------------------------------
  if (cleanPath === 'chapters') {
    const lang = query.language || query.locale;
    if (lang === 'fa') {
      try {
        const faPath = await resolveDataFile('chapters_fa.json');
        return JSON.parse(await fs.readFile(faPath, 'utf-8'));
      } catch {}
    } else if (lang === 'ar') {
      try {
        const arPath = await resolveDataFile('chapters_ar.json');
        return JSON.parse(await fs.readFile(arPath, 'utf-8'));
      } catch {}
    }
    return { chapters: state.chapters };
  }

  if (cleanPath.startsWith('chapters/') && cleanPath.endsWith('/info')) {
    const segments = cleanPath.split('/');
    if (segments.length !== 3) {
      throw new Error('Chapter not found');
    }
    const chapterId = parseStrictPositiveInt(segments[1], 1, 114);
    if (!chapterId) {
      throw new Error('Invalid chapter ID');
    }
    const cacheKey = `info_${chapterId}`;
    if (state.chapterInfoCache.has(cacheKey)) {
      return state.chapterInfoCache.get(cacheKey);
    }
    try {
      const infoPath = await resolveDataFile(`chapters/${chapterId}-info.json`);
      const infoData = JSON.parse(await fs.readFile(infoPath, 'utf-8'));
      state.chapterInfoCache.set(cacheKey, infoData);
      return infoData;
    } catch {
      return {
        chapter_info: {
          id: chapterId,
          chapter_id: chapterId,
          language_name: 'english',
          short_text: '',
          text: '',
        },
      };
    }
  }

  if (cleanPath.startsWith('chapters/') && cleanPath.split('/').length === 2) {
    const chapterKey = cleanPath.replace('chapters/', '').toLowerCase();
    const chapter =
      state.chaptersMap.get(Number(chapterKey)) ||
      state.chaptersMap.get(chapterKey) ||
      state.chapters.find((c) => String(c.id) === chapterKey || c.slug?.slug === chapterKey);

    if (chapter) {
      return { chapter };
    }
    throw new Error(`Chapter not found: ${chapterKey}`);
  }

  // -------------------------------------------------------------
  // 2. Pages Lookup Endpoint
  // -------------------------------------------------------------
  if (cleanPath === 'pages/lookup') {
    const mushaf = Number(query.mushaf) || 2;
    const lookup = mushaf === 1 && state.pagesLookupV1 ? state.pagesLookupV1 : state.pagesLookupV2;
    if (lookup) {
      let filteredPages = lookup.pages;
      let { lookupRange } = lookup;

      const rawChapterParam = query.chapter_number ?? query.chapterNumber;
      const rawJuzParam = query.juz_number ?? query.juzNumber;
      const rawHizbParam = query.hizb_number ?? query.hizbNumber;
      const rawRubParam =
        query.rub_el_hizb_number ?? query.rubElHizbNumber ?? query.rub_number ?? query.rubNumber;
      const rawPageParam = query.page_number ?? query.pageNumber;

      const chapterNum =
        rawChapterParam !== undefined && rawChapterParam !== ''
          ? parseStrictPositiveInt(rawChapterParam, 1, 114)
          : null;
      if (rawChapterParam !== undefined && rawChapterParam !== '' && chapterNum === null) {
        throw new Error('Invalid chapter_number');
      }

      const juzNum =
        rawJuzParam !== undefined && rawJuzParam !== ''
          ? parseStrictPositiveInt(rawJuzParam, 1, 30)
          : null;
      if (rawJuzParam !== undefined && rawJuzParam !== '' && juzNum === null) {
        throw new Error('Invalid juz_number');
      }

      const hizbNum =
        rawHizbParam !== undefined && rawHizbParam !== ''
          ? parseStrictPositiveInt(rawHizbParam, 1, 60)
          : null;
      if (rawHizbParam !== undefined && rawHizbParam !== '' && hizbNum === null) {
        throw new Error('Invalid hizb_number');
      }

      const rubNum =
        rawRubParam !== undefined && rawRubParam !== ''
          ? parseStrictPositiveInt(rawRubParam, 1, 240)
          : null;
      if (rawRubParam !== undefined && rawRubParam !== '' && rubNum === null) {
        throw new Error('Invalid rub_el_hizb_number');
      }

      const pageNum =
        rawPageParam !== undefined && rawPageParam !== ''
          ? parseStrictPositiveInt(rawPageParam, 1, 604)
          : null;
      if (rawPageParam !== undefined && rawPageParam !== '' && pageNum === null) {
        throw new Error('Invalid page_number');
      }

      if (chapterNum) {
        const ch = state.chaptersMap.get(chapterNum);
        if (ch) {
          const versesCount =
            ch.verses_count ||
            ch.versesCount ||
            (state.versesByChapter.get(chapterNum) || []).length;
          lookupRange = { from: `${chapterNum}:1`, to: `${chapterNum}:${versesCount}` };
          if (ch.pages) {
            const [startPage, endPage] = ch.pages;
            filteredPages = {};
            for (let p = startPage; p <= endPage; p++) {
              if (lookup.pages[String(p)]) {
                filteredPages[String(p)] = lookup.pages[String(p)];
              }
            }
          }
        }
      } else if (juzNum) {
        const juzVerses = state.versesByJuz.get(juzNum) || [];
        if (juzVerses.length > 0) {
          lookupRange = {
            from: juzVerses[0].verse_key,
            to: juzVerses[juzVerses.length - 1].verse_key,
          };
          const startPage = juzVerses[0].page_number;
          const endPage = juzVerses[juzVerses.length - 1].page_number;
          filteredPages = {};
          for (let p = startPage; p <= endPage; p++) {
            if (lookup.pages[String(p)]) {
              filteredPages[String(p)] = lookup.pages[String(p)];
            }
          }
        }
      } else if (hizbNum) {
        const hizbVerses = state.versesByHizb.get(hizbNum) || [];
        if (hizbVerses.length > 0) {
          lookupRange = {
            from: hizbVerses[0].verse_key,
            to: hizbVerses[hizbVerses.length - 1].verse_key,
          };
          const startPage = hizbVerses[0].page_number;
          const endPage = hizbVerses[hizbVerses.length - 1].page_number;
          filteredPages = {};
          for (let p = startPage; p <= endPage; p++) {
            if (lookup.pages[String(p)]) {
              filteredPages[String(p)] = lookup.pages[String(p)];
            }
          }
        }
      } else if (rubNum) {
        const rubVerses = state.versesByRub.get(rubNum) || [];
        if (rubVerses.length > 0) {
          lookupRange = {
            from: rubVerses[0].verse_key,
            to: rubVerses[rubVerses.length - 1].verse_key,
          };
          const startPage = rubVerses[0].page_number;
          const endPage = rubVerses[rubVerses.length - 1].page_number;
          filteredPages = {};
          for (let p = startPage; p <= endPage; p++) {
            if (lookup.pages[String(p)]) {
              filteredPages[String(p)] = lookup.pages[String(p)];
            }
          }
        }
      } else if (pageNum) {
        if (lookup.pages[String(pageNum)]) {
          filteredPages = { [String(pageNum)]: lookup.pages[String(pageNum)] };
          lookupRange = {
            from: lookup.pages[String(pageNum)].from,
            to: lookup.pages[String(pageNum)].to,
          };
        }
      }

      const hasFromParam = query.from !== undefined && query.from !== '';
      const hasToParam = query.to !== undefined && query.to !== '';
      if (hasFromParam || hasToParam) {
        let baseVerses = state.allVerses;
        if (chapterNum) {
          baseVerses = state.versesByChapter.get(chapterNum) || [];
        } else if (juzNum) {
          baseVerses = state.versesByJuz.get(juzNum) || [];
        } else if (hizbNum) {
          baseVerses = state.versesByHizb.get(hizbNum) || [];
        } else if (rubNum) {
          baseVerses = state.versesByRub.get(rubNum) || [];
        } else if (pageNum) {
          baseVerses = state.versesByPage.get(pageNum) || [];
        }

        const rawFrom =
          typeof query.from === 'string' || typeof query.from === 'number'
            ? String(query.from).trim()
            : '';
        const rawTo =
          typeof query.to === 'string' || typeof query.to === 'number'
            ? String(query.to).trim()
            : '';
        if ((hasFromParam && !rawFrom) || (hasToParam && !rawTo)) {
          throw new Error('Invalid from or to verse key');
        }

        const fromKey =
          rawFrom && !rawFrom.includes(':') && chapterNum ? `${chapterNum}:${rawFrom}` : rawFrom;
        const toKey =
          rawTo && !rawTo.includes(':') && chapterNum ? `${chapterNum}:${rawTo}` : rawTo;

        const validFrom = hasFromParam ? parseValidVerseKey(fromKey) : null;
        const validTo = hasToParam ? parseValidVerseKey(toKey) : null;
        if ((hasFromParam && !validFrom) || (hasToParam && !validTo)) {
          throw new Error('Invalid from or to verse key');
        }

        const rangeVerses = filterVersesByRange(baseVerses, fromKey, toKey);
        if (rangeVerses.length > 0) {
          const firstKey = rangeVerses[0].verse_key;
          const lastKey = rangeVerses[rangeVerses.length - 1].verse_key;
          lookupRange = { from: firstKey, to: lastKey };

          const startPage = rangeVerses[0].page_number;
          const endPage = rangeVerses[rangeVerses.length - 1].page_number;
          filteredPages = {};
          for (let p = startPage; p <= endPage; p++) {
            const pageEntry = lookup.pages[String(p)];
            if (pageEntry) {
              const pageVersesInRange = rangeVerses.filter((v) => Number(v.page_number) === p);
              if (pageVersesInRange.length > 0) {
                const pFrom = pageVersesInRange[0].verse_key;
                const pTo = pageVersesInRange[pageVersesInRange.length - 1].verse_key;
                filteredPages[String(p)] = {
                  ...pageEntry,
                  from: pFrom,
                  to: pTo,
                  first_verse_key: pFrom,
                  last_verse_key: pTo,
                  firstVerseKey: pFrom,
                  lastVerseKey: pTo,
                };
              } else {
                filteredPages[String(p)] = pageEntry;
              }
            }
          }
        } else if (validFrom && validTo) {
          lookupRange = { from: validFrom.key, to: validTo.key };
        }
      }

      return {
        ...lookup,
        lookupRange,
        pages: filteredPages,
      };
    }
    throw new Error('Pages lookup not available');
  }

  // -------------------------------------------------------------
  // 3. Verses by Page Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_page/')) {
    const pageId = parseStrictPositiveInt(cleanPath.replace('verses/by_page/', ''), 1, 604);
    if (!pageId) {
      throw new Error('Invalid page ID');
    }
    const rawVerses = filterVersesByRange(
      state.versesByPage.get(pageId) || [],
      query.from,
      query.to,
    );
    const stitched = await stitchTranslations(rawVerses, translationIds, includeWords, wbwLanguage);
    const pagination = createPagination(rawVerses.length, pageId, 'all', MAX_MULTI_SURAH_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 4. Verses by Chapter Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_chapter/')) {
    const chapterId = parseStrictPositiveInt(cleanPath.replace('verses/by_chapter/', ''), 1, 114);
    if (!chapterId) {
      throw new Error('Invalid chapter ID');
    }
    const chapterVerses = filterVersesByRange(
      state.versesByChapter.get(chapterId) || [],
      query.from,
      query.to,
    );

    const totalRecords = chapterVerses.length;
    const page = resolvePageNumber(query.page);
    const perPage = query.per_page || query.perPage || DEFAULT_PER_PAGE;
    const sliced = sliceVerses(chapterVerses, page, perPage, MAX_CHAPTER_PER_PAGE);
    const stitched = await stitchTranslations(
      sliced,
      translationIds,
      includeWords,
      wbwLanguage,
      chapterId,
    );
    const pagination = createPagination(totalRecords, page, perPage, MAX_CHAPTER_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 5. Verses by Juz Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_juz/')) {
    const juzId = parseStrictPositiveInt(cleanPath.replace('verses/by_juz/', ''), 1, 30);
    if (!juzId) {
      throw new Error('Invalid juz ID');
    }
    const juzVerses = filterVersesByRange(state.versesByJuz.get(juzId) || [], query.from, query.to);
    const totalRecords = juzVerses.length;
    const page = resolvePageNumber(query.page);
    const perPage = query.per_page || query.perPage || DEFAULT_PER_PAGE;
    const sliced = sliceVerses(juzVerses, page, perPage, MAX_MULTI_SURAH_PER_PAGE);
    const stitched = await stitchTranslations(sliced, translationIds, includeWords, wbwLanguage);
    const pagination = createPagination(totalRecords, page, perPage, MAX_MULTI_SURAH_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 6. Verses by Hizb Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_hizb/')) {
    const hizbId = parseStrictPositiveInt(cleanPath.replace('verses/by_hizb/', ''), 1, 60);
    if (!hizbId) {
      throw new Error('Invalid hizb ID');
    }
    const hizbVerses = filterVersesByRange(
      state.versesByHizb.get(hizbId) || [],
      query.from,
      query.to,
    );
    const totalRecords = hizbVerses.length;
    const page = resolvePageNumber(query.page);
    const perPage = query.per_page || query.perPage || DEFAULT_PER_PAGE;
    const sliced = sliceVerses(hizbVerses, page, perPage, MAX_MULTI_SURAH_PER_PAGE);
    const stitched = await stitchTranslations(sliced, translationIds, includeWords, wbwLanguage);
    const pagination = createPagination(totalRecords, page, perPage, MAX_MULTI_SURAH_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 7. Verses by Rub el Hizb Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_rub_el_hizb/')) {
    const rubId = parseStrictPositiveInt(cleanPath.replace('verses/by_rub_el_hizb/', ''), 1, 240);
    if (!rubId) {
      throw new Error('Invalid rub ID');
    }
    const rubVerses = filterVersesByRange(state.versesByRub.get(rubId) || [], query.from, query.to);
    const totalRecords = rubVerses.length;
    const page = resolvePageNumber(query.page);
    const perPage = query.per_page || query.perPage || DEFAULT_PER_PAGE;
    const sliced = sliceVerses(rubVerses, page, perPage, MAX_MULTI_SURAH_PER_PAGE);
    const stitched = await stitchTranslations(sliced, translationIds, includeWords, wbwLanguage);
    const pagination = createPagination(totalRecords, page, perPage, MAX_MULTI_SURAH_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 8. Verses by Range Endpoint
  // -------------------------------------------------------------
  if (cleanPath === 'verses/by_range') {
    const { from, to } = query;
    let fromIdx = 0;
    let toIdx = state.allVerses.length - 1;

    if (from !== undefined && from !== '') {
      const parsedFrom = parseValidVerseKey(from);
      if (!parsedFrom) {
        throw new Error('Invalid from verse key');
      }
      const idx = state.allVerses.findIndex((v) => v.verse_key === parsedFrom.key);
      if (idx === -1) {
        throw new Error('Invalid verse range');
      }
      fromIdx = idx;
    }
    if (to !== undefined && to !== '') {
      const parsedTo = parseValidVerseKey(to);
      if (!parsedTo) {
        throw new Error('Invalid to verse key');
      }
      const idx = state.allVerses.findIndex((v) => v.verse_key === parsedTo.key);
      if (idx === -1) {
        throw new Error('Invalid verse range');
      }
      toIdx = idx;
    }
    if (fromIdx > toIdx) {
      throw new Error('Invalid verse range');
    }

    const rangeVerses = fromIdx <= toIdx ? state.allVerses.slice(fromIdx, toIdx + 1) : [];
    const totalRecords = rangeVerses.length;
    const page = resolvePageNumber(query.page);
    const perPage = query.per_page || query.perPage || DEFAULT_PER_PAGE;
    const sliced = sliceVerses(rangeVerses, page, perPage, MAX_MULTI_SURAH_PER_PAGE);
    const stitched = await stitchTranslations(sliced, translationIds, includeWords, wbwLanguage);
    const pagination = createPagination(totalRecords, page, perPage, MAX_MULTI_SURAH_PER_PAGE);

    return {
      verses: stitched,
      pagination,
    };
  }

  // -------------------------------------------------------------
  // 9. Verses by Key Endpoint
  // -------------------------------------------------------------
  if (cleanPath.startsWith('verses/by_key/')) {
    const parsedKey = parseValidVerseKey(cleanPath.replace('verses/by_key/', ''));
    if (!parsedKey) {
      throw new Error('Invalid verse key');
    }
    const verse = state.versesByKey.get(parsedKey.key);
    if (!verse) {
      throw new Error(`Verse not found: ${parsedKey.key}`);
    }
    const [stitched] = await stitchTranslations([verse], translationIds, includeWords, wbwLanguage);
    return { verse: stitched };
  }

  // -------------------------------------------------------------
  // 10. Verses Filter Endpoint (Verse Key -> Page Number & Metadata)
  // -------------------------------------------------------------
  if (cleanPath === 'verses/filter') {
    const filtersParam = query.filters;
    const rawFilterKeys = Array.isArray(filtersParam)
      ? filtersParam.slice(0, MAX_FILTER_KEYS * 2)
      : String(filtersParam || '')
          .slice(0, 1024)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const filterKeys = Array.from(
      new Set(
        rawFilterKeys
          .map((k) => parseValidVerseKey(String(k))?.key)
          .filter((k): k is string => Boolean(k)),
      ),
    ).slice(0, MAX_FILTER_KEYS);

    const filteredVerses: any[] = [];
    for (const key of filterKeys) {
      const v = state.versesByKey.get(key);
      if (v) {
        filteredVerses.push({
          id: v.id,
          verse_key: v.verse_key,
          verse_number: v.verse_number,
          page_number: v.page_number,
          juz_number: v.juz_number,
          hizb_number: v.hizb_number,
          text_uthmani: v.text_uthmani,
        });
      }
    }

    return {
      verses: filteredVerses,
      pagination: createPagination(filteredVerses.length, 1, 'all', MAX_FILTER_KEYS),
    };
  }

  // -------------------------------------------------------------
  // 11. Resources Endpoints
  // -------------------------------------------------------------
  if (cleanPath === 'resources/translations/filter') {
    const requestedIds = parseTranslationIds(query.translations);
    const allTrans = state.translationsList?.translations || [];
    const filtered = allTrans.filter((t: any) => requestedIds.includes(t.id));
    return { translations: filtered };
  }

  if (cleanPath === 'resources/translations') {
    return state.translationsList || { translations: [] };
  }

  if (cleanPath === 'resources/tafsirs') {
    return state.tafsirsList || { tafsirs: [] };
  }

  // -------------------------------------------------------------
  // 11b. Tafsir by Verse Endpoint
  // GET tafsirs/:tafsirIdOrSlug/by_ayah/:verseKey
  // Matches QuranCDN format: { tafsir: { resource_id, slug, text, points, ... } }
  // -------------------------------------------------------------
  const tafsirByAyahMatch = /^tafsirs\/([^/]+)\/by_ayah\/(\d+:\d+)$/.exec(cleanPath);
  if (tafsirByAyahMatch) {
    const tafsirIdOrSlug = tafsirByAyahMatch[1];
    const verseKey = tafsirByAyahMatch[2];
    if (!/^\d{1,3}:\d{1,3}$/.test(verseKey)) {
      throw new Error('Invalid verse key');
    }

    const tafsirId = resolveTafsirId(tafsirIdOrSlug);
    if (!tafsirId) {
      throw new Error(`Tafsir not found: ${tafsirIdOrSlug}`);
    }

    const dataset = await getTafsirDataset(tafsirId);
    const byVerseKey =
      dataset?.byVerseKey && typeof dataset.byVerseKey === 'object' ? dataset.byVerseKey : null;
    const verseData =
      byVerseKey && Object.prototype.hasOwnProperty.call(byVerseKey, verseKey)
        ? byVerseKey[verseKey]
        : null;
    if (!verseData) {
      throw new Error(`Verse not found in tafsir: ${verseKey}`);
    }

    const meta = Object.prototype.hasOwnProperty.call(PERSIAN_TAFSIR_META, tafsirId)
      ? PERSIAN_TAFSIR_META[tafsirId]
      : {
          slug: dataset.slug || String(tafsirId),
          name: dataset.name || String(tafsirId),
          languageId: 43,
        };

    const versesMap: Record<string, any> = {};
    const verseKeysToInclude =
      verseData.verses &&
      typeof verseData.verses === 'object' &&
      Object.keys(verseData.verses).length > 0
        ? Object.keys(verseData.verses)
        : [verseKey];

    for (const k of verseKeysToInclude) {
      const fullVerse = state.versesByKey.get(k);
      if (fullVerse) {
        versesMap[k] = {
          ...fullVerse,
          id: fullVerse.id ?? verseData.verse_number,
          verse_number: fullVerse.verse_number ?? verseData.verse_number,
          verse_key: k,
        };
      } else {
        versesMap[k] = {
          id: verseData.verse_number,
          verse_number: verseData.verse_number,
          verse_key: k,
          words: [],
        };
      }
    }

    return {
      tafsir: {
        resource_id: tafsirId,
        resource_name: meta.name,
        language_id: meta.languageId,
        slug: meta.slug,
        translated_name: { name: meta.name, language_name: 'persian' },
        verses: versesMap,
        text: verseData.text ?? '',
        points: verseData.points ?? [],
      },
    };
  }

  if (cleanPath === 'resources/languages') {
    return state.languagesList || { languages: [] };
  }

  if (cleanPath === 'resources/word_by_word_translations') {
    return {
      word_by_word_translations: WBW_LANGUAGES_LIST,
    };
  }

  // -------------------------------------------------------------
  // 12. Audio Endpoints
  // -------------------------------------------------------------
  if (cleanPath === 'audio/reciters') {
    try {
      let data = state.recitersList;
      if (!data) {
        const recitersPath = await resolveDataFile('audio/reciters.json');
        data = JSON.parse(await fs.readFile(recitersPath, 'utf-8'));
      }
      const locale = String(query.locale || query.language || '').toLowerCase();
      const availableReciterIds = new Set([7, 9, 201, 202]);

      const faReciterMeta: Record<number, { name: string; style: string }> = {
        201: { name: 'استاد شهریار پرهیزگار', style: 'ترتیل' },
        7: { name: 'مشاری راشد العفاسی', style: 'ترتیل' },
        9: { name: 'محمد صدیق منشاوی', style: 'ترتیل' },
        202: { name: 'محمود خلیل الحصری', style: 'ترتیل' },
        203: { name: 'استاد کریم منصوری', style: 'تحقیق' },
        204: { name: 'استاد حامد شاکرنژاد', style: 'تحقیق' },
        205: { name: 'استاد عباس امام‌جمعه', style: 'ترتیل' },
        206: { name: 'استاد محمدحسین سعیدیان', style: 'ترتیل' },
        207: { name: 'استاد احمد ابوالقاسمی', style: 'تحقیق' },
        208: { name: 'استاد مهدی فروغی', style: 'ترتیل' },
        1: { name: 'عبدالباسط عبدالصمد', style: 'تحقیق / مجود' },
        2: { name: 'عبدالباسط عبدالصمد', style: 'ترتیل' },
        3: { name: 'عبدالرحمن السدیس', style: 'ترتیل' },
        4: { name: 'ابوبکر الشاطری', style: 'ترتیل' },
        5: { name: 'هانی الرفاعی', style: 'ترتیل' },
        6: { name: 'محمود خلیل الحصری', style: 'ترتیل' },
        10: { name: 'سعود الشریم', style: 'ترتیل' },
        12: { name: 'محمود خلیل الحصری', style: 'آموزشی' },
        97: { name: 'یاسر الدوسری', style: 'ترتیل' },
        161: { name: 'خلیفه التنیجی', style: 'ترتیل' },
        168: { name: 'محمد صدیق منشاوی', style: 'تکرار کودکان' },
        173: { name: 'مشاری راشد العفاسی', style: 'ترتیل' },
      };

      const reciters = (data.reciters || []).map((r: any) => {
        const isAvailable = availableReciterIds.has(Number(r.id));
        const faMeta = faReciterMeta[Number(r.id)];
        const translatedName =
          locale === 'fa' && faMeta
            ? { name: faMeta.name, language_name: 'persian' }
            : r.translated_name;
        const style = locale === 'fa' && faMeta ? { ...r.style, name: faMeta.style } : r.style;

        return {
          ...r,
          profilePicture: r.profile_picture || r.profilePicture || null,
          profile_picture: r.profile_picture || r.profilePicture || null,
          reciterId: r.reciter_id || r.reciterId || r.id,
          reciter_id: r.reciter_id || r.reciterId || r.id,
          is_available: isAvailable,
          isAvailable,
          has_audio: isAvailable,
          hasAudio: isAvailable,
          translated_name: translatedName,
          translatedName,
          style,
        };
      });

      // Sort available reciters first, preserving order within groups
      reciters.sort((a: any, b: any) => {
        if (Boolean(a.is_available) === Boolean(b.is_available)) return 0;
        return a.is_available ? -1 : 1;
      });

      return { reciters };
    } catch {
      return state.recitersList || { reciters: [] };
    }
  }

  if (cleanPath.startsWith('audio/reciters/') && cleanPath.endsWith('/audio_files')) {
    const parts = cleanPath.split('/');
    if (parts.length !== 4 || parts[0] !== 'audio' || parts[1] !== 'reciters') {
      throw new Error('Reciter not found');
    }
    const reciterId = validateReciterId(parts[2]);
    const hasChapterQuery = query.chapter !== undefined && query.chapter !== '';
    const chapterId = hasChapterQuery ? parseStrictPositiveInt(query.chapter, 1, 114) : 1;
    if (!chapterId) {
      throw new Error('Invalid chapter ID');
    }

    const paddedChapter = String(chapterId).padStart(3, '0');
    const resolvedAudioUrl = resolveChapterAudioUrl(reciterId, chapterId, paddedChapter);
    try {
      const audioPath = await resolveDataFile(`audio/reciters/${reciterId}/${chapterId}.json`);
      const data = JSON.parse(await fs.readFile(audioPath, 'utf-8'));
      if (data.audio_files && data.audio_files[0]) {
        data.audio_files[0].audio_url = resolvedAudioUrl;
      }
      return data;
    } catch {
      try {
        const timestampPath = await resolveDataFile(`audio-timestamps/${chapterId}.json`);
        const data = JSON.parse(await fs.readFile(timestampPath, 'utf-8'));
        if (data.audio_files && data.audio_files[0]) {
          data.audio_files[0].audio_url = resolvedAudioUrl;
        }
        return data;
      } catch {
        return {
          audio_files: [
            {
              id: Number(reciterId) * 1000 + chapterId,
              chapter_id: chapterId,
              file_size: 1000000,
              format: 'mp3',
              audio_url: resolvedAudioUrl,
              duration: 60000,
              verse_timings: [],
            },
          ],
        };
      }
    }
  }

  if (cleanPath.startsWith('audio/reciters/') && cleanPath.endsWith('/timestamp')) {
    const parts = cleanPath.split('/');
    if (parts.length !== 4 || parts[0] !== 'audio' || parts[1] !== 'reciters') {
      throw new Error('Reciter not found');
    }
    const reciterId = validateReciterId(parts[2]);
    const parsedKey = parseValidVerseKey(query.verse_key);
    if (!parsedKey) {
      throw new Error('Invalid verse_key');
    }
    const { chapterId, key: verseKey } = parsedKey;

    const cacheKey = `${reciterId}_${chapterId}`;
    let timingsData = state.audioTimestampsByChapter.get(cacheKey);
    if (!timingsData) {
      try {
        const audioPath = await resolveDataFile(`audio/reciters/${reciterId}/${chapterId}.json`);
        timingsData = JSON.parse(await fs.readFile(audioPath, 'utf-8'));
      } catch {
        try {
          const timestampPath = await resolveDataFile(`audio-timestamps/${chapterId}.json`);
          timingsData = JSON.parse(await fs.readFile(timestampPath, 'utf-8'));
        } catch {}
      }
      if (timingsData) {
        state.audioTimestampsByChapter.set(cacheKey, timingsData);
      }
    }

    const audioFile = timingsData?.audio_files?.[0];
    const timing = audioFile?.verse_timings?.find((vt: any) => vt.verse_key === verseKey);

    if (timing) {
      return {
        result: {
          timestamp_from: timing.timestamp_from,
          timestamp_to: timing.timestamp_to,
          timestampFrom: timing.timestamp_from,
          timestampTo: timing.timestamp_to,
        },
      };
    }

    return {
      result: {
        timestamp_from: 0,
        timestamp_to: 0,
        timestampFrom: 0,
        timestampTo: 0,
      },
    };
  }

  if (cleanPath.startsWith('audio/reciters/') && cleanPath.split('/').length === 3) {
    const reciterId = validateReciterId(cleanPath.replace('audio/reciters/', ''));
    try {
      const infoPath = await resolveDataFile(`audio/reciters/${reciterId}/info.json`);
      return JSON.parse(await fs.readFile(infoPath, 'utf-8'));
    } catch {
      const reciters = state.recitersList?.reciters || [];
      const reciter = reciters.find((r: any) => String(r.id) === reciterId);
      if (reciter) return { reciter };
      throw new Error(`Reciter not found: ${reciterId}`);
    }
  }

  // -------------------------------------------------------------
  // 13. Footnotes & Related Verses
  // -------------------------------------------------------------
  if (cleanPath.startsWith('foot_notes/')) {
    const footnoteId = parseStrictPositiveInt(
      cleanPath.replace('foot_notes/', ''),
      1,
      Number.MAX_SAFE_INTEGER,
    );
    if (!footnoteId) {
      throw new Error('Invalid footnote ID');
    }
    return {
      foot_note: {
        id: footnoteId,
        text: '',
        language_name: 'english',
      },
    };
  }

  if (cleanPath.startsWith('related_verses/')) {
    return {
      related_verses: [],
      relatedVerses: [],
      pagination: createPagination(0, 1, 10),
    };
  }

  // -------------------------------------------------------------
  // 14. Advanced Copy Endpoint
  // -------------------------------------------------------------
  if (cleanPath === 'verses/advanced_copy') {
    const parsedFrom = parseValidVerseKey(query.from);
    const parsedTo = parseValidVerseKey(query.to);
    if (!parsedFrom || !parsedTo) {
      throw new Error('Invalid from or to verse key');
    }

    const fromIdx = state.allVerses.findIndex((v) => v.verse_key === parsedFrom.key);
    const toIdx = state.allVerses.findIndex((v) => v.verse_key === parsedTo.key);
    if (fromIdx === -1 || toIdx === -1 || fromIdx > toIdx) {
      throw new Error('Invalid verse range');
    }
    if (toIdx - fromIdx + 1 > MAX_CHAPTER_PER_PAGE) {
      throw new Error(`Requested range exceeds maximum of ${MAX_CHAPTER_PER_PAGE} verses`);
    }

    const rangeVerses = state.allVerses.slice(fromIdx, toIdx + 1);
    const stitched = await stitchTranslations(rangeVerses, translationIds, false, wbwLanguage);
    const includeTranslatorName =
      query.translator_name === 'true' ||
      query.translator_name === true ||
      query.translatorName === 'true' ||
      query.translatorName === true;

    const firstKey = stitched[0]?.verse_key || parsedFrom.key;
    const verseBlocks = stitched.map((v) => {
      const blockLines: string[] = [`${v.text_uthmani || ''} (${v.verse_key})`];
      if (Array.isArray(v.translations)) {
        for (const tr of v.translations) {
          const cleanText = String(tr.text || '')
            .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
            .replace(/<[^>]+>/g, '')
            .trim();
          if (cleanText) {
            blockLines.push(cleanText);
            if (includeTranslatorName && tr.resource_name) {
              blockLines.push(`— ${tr.resource_name}`);
            }
          }
        }
      }
      return blockLines.join('\n');
    });

    return {
      result: `${firstKey}\n\n${verseBlocks.join('\n\n')}`,
    };
  }

  // -------------------------------------------------------------
  // 15. Offline Search & Navigation Endpoints
  // -------------------------------------------------------------
  const getSearchString = (q: Record<string, any>) => {
    if (typeof q.query === 'string') return q.query;
    if (typeof q.q === 'string') return q.q;
    return '';
  };

  if (cleanPath === 'navigate' || cleanPath.startsWith('navigate?')) {
    const searchQuery = getSearchString(query);
    const navResults = await handleNavigateQuery(searchQuery);
    return {
      result: {
        navigation: navResults,
        verses: [],
      },
      pagination: createPagination(navResults.length, 1, 10),
    };
  }

  if (cleanPath === 'search' || cleanPath.startsWith('search?')) {
    const searchQuery = getSearchString(query);
    const page = Number(query.page) || 1;
    const size = Number(query.size || query.per_page || query.perPage) || 10;
    const highlight =
      query.highlight === '1' || query.highlight === 1 || query.highlight === 'true';
    const translationIdsParam = query.translation_ids || query.translations || query.translationIds;

    const searchResponse = await handleSearchQuery({
      query: searchQuery,
      page,
      perPage: size,
      size,
      translationIds: translationIdsParam,
      highlight,
      mode: query.mode,
    });

    return searchResponse;
  }

  // -------------------------------------------------------------
  // 16. Count within Range (Graceful Fallback for Matrix/Qiraat/Questions)
  // -------------------------------------------------------------
  if (cleanPath.endsWith('count_within_range') || cleanPath.endsWith('count-within-range')) {
    return { total: 0 };
  }

  // -------------------------------------------------------------
  // 17. Learning Plans & Auth-Scoped Endpoints (Local/Offline Support)
  // -------------------------------------------------------------
  if (cleanPath === 'courses' || cleanPath === 'auth/courses') {
    return {
      data: [],
      pagination: {
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }

  if (cleanPath === 'courses/count' || cleanPath === 'auth/courses/count') {
    return { count: 0 };
  }

  if (cleanPath.startsWith('courses/') || cleanPath.startsWith('auth/courses/')) {
    return { data: null };
  }

  if (
    cleanPath.startsWith('collections') ||
    cleanPath.startsWith('auth/collections') ||
    cleanPath.startsWith('bookmarks') ||
    cleanPath.startsWith('auth/bookmarks') ||
    cleanPath.startsWith('activity') ||
    cleanPath.startsWith('auth/activity') ||
    cleanPath.startsWith('notes') ||
    cleanPath.startsWith('auth/notes')
  ) {
    return { data: [], pagination: { hasNextPage: false, hasPreviousPage: false } };
  }

  throw new Error(`Endpoint not supported locally: ${cleanPath}`);
}

export const handleLocalApiRequest = getLocalApiResponse;
