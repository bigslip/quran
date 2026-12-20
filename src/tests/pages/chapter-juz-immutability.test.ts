/* eslint-disable max-lines, react-func/max-lines-per-function */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getStaticProps as getChapterStaticProps } from '@/pages/[chapterId]';
import { getStaticProps as getHizbStaticProps } from '@/pages/hizb/[hizbId]';
import { getStaticProps as getJuzStaticProps } from '@/pages/juz/[juzId]';
import { getStaticProps as getRubStaticProps } from '@/pages/rub/[rubId]';

const mockGetPagesLookup = vi.hoisted(() => vi.fn());
const mockGetChapterVerses = vi.hoisted(() => vi.fn());
const mockGetRangeVerses = vi.hoisted(() => vi.fn());
const mockGetChapterIdBySlug = vi.hoisted(() => vi.fn());
const mockGetJuzVerses = vi.hoisted(() => vi.fn());
const mockGetRubVerses = vi.hoisted(() => vi.fn());
const mockGetHizbVerses = vi.hoisted(() => vi.fn());

vi.mock('@/api', () => ({
  getPagesLookup: mockGetPagesLookup,
  getChapterVerses: mockGetChapterVerses,
  getRangeVerses: mockGetRangeVerses,
  getChapterIdBySlug: mockGetChapterIdBySlug,
  getJuzVerses: mockGetJuzVerses,
  getRubVerses: mockGetRubVerses,
  getHizbVerses: mockGetHizbVerses,
}));

vi.mock('@/lib/sentry', () => ({
  logErrorToSentry: vi.fn(),
}));

vi.mock('@/components/NextSeoWrapper', () => ({
  default: () => null,
}));

vi.mock('@/components/QuranReader', () => ({
  default: () => null,
}));

vi.mock('@/components/seo/ChapterJsonLd', () => ({
  default: () => null,
}));

vi.mock('@/utils/chapter', async () => {
  const actual = await vi.importActual<typeof import('@/utils/chapter')>('@/utils/chapter');
  return {
    ...actual,
    getAllChaptersData: vi.fn().mockResolvedValue({
      1: {
        id: 1,
        versesCount: 7,
        slug: 'al-fatihah',
        revelationPlace: 'makkah',
        transliteratedName: 'Al-Fatihah',
        translatedName: 'The Opener',
      },
      2: {
        id: 2,
        versesCount: 286,
        slug: 'al-baqarah',
        revelationPlace: 'madinah',
        transliteratedName: 'Al-Baqarah',
        translatedName: 'The Cow',
      },
    }),
  };
});

const createFrozenLookup = (from: string, to: string) =>
  Object.freeze({
    lookupRange: Object.freeze({ from, to }),
    pages: Object.freeze({
      '1': Object.freeze({ from, to, firstVerseKey: from, lastVerseKey: to }),
    }),
    totalPage: 604,
  });

const createFrozenVersesResponse = (verseKey = '1:1') =>
  Object.freeze({
    verses: Object.freeze([Object.freeze({ id: 1, verseKey, verseNumber: 1, chapterId: 1 })]),
    pagination: Object.freeze({ perPage: 10, currentPage: 1, totalPages: 1, totalRecords: 1 }),
  });

describe('SSR getStaticProps response immutability (F2.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not mutate frozen versesResponse in [chapterId] chapter branch', async () => {
    const frozenLookup = createFrozenLookup('1:1', '1:7');
    const frozenVerses = createFrozenVersesResponse('1:1');
    mockGetPagesLookup.mockResolvedValue(frozenLookup);
    mockGetChapterVerses.mockResolvedValue(frozenVerses);

    const result = (await getChapterStaticProps({
      params: { chapterId: 'al-fatihah' },
      locale: 'en',
    })) as any;

    expect(result.props.versesResponse).not.toBe(frozenVerses);
    expect(result.props.versesResponse.metaData).toEqual({ numberOfVerses: 7 });
    expect(result.props.versesResponse.pagesLookup).toBe(frozenLookup);
    expect((frozenVerses as any).metaData).toBeUndefined();
    expect((frozenVerses as any).pagesLookup).toBeUndefined();
  });

  it('does not mutate frozen versesResponse in [chapterId] single-verse and ranges branches', async () => {
    const singleLookup = createFrozenLookup('2:255', '2:255');
    const singleVerses = createFrozenVersesResponse('2:255');
    mockGetPagesLookup.mockResolvedValueOnce(singleLookup);
    mockGetChapterVerses.mockResolvedValueOnce(singleVerses);

    const singleResult = (await getChapterStaticProps({
      params: { chapterId: 'ayatul-kursi' },
      locale: 'en',
    })) as any;

    expect(singleResult.props.versesResponse).not.toBe(singleVerses);
    expect(singleResult.props.versesResponse.metaData).toEqual({ numberOfVerses: 1 });
    expect(singleResult.props.versesResponse.pagesLookup).toBe(singleLookup);
    expect((singleVerses as any).metaData).toBeUndefined();

    const rangeLookup = createFrozenLookup('1:1', '1:3');
    const rangeVerses = createFrozenVersesResponse('1:1');
    mockGetPagesLookup.mockResolvedValueOnce(rangeLookup);
    mockGetRangeVerses.mockResolvedValueOnce(rangeVerses);

    const rangeResult = (await getChapterStaticProps({
      params: { chapterId: '1:1-1:3' },
      locale: 'en',
    })) as any;

    expect(rangeResult.props.versesResponse).not.toBe(rangeVerses);
    expect(rangeResult.props.versesResponse.metaData).toEqual({ numberOfVerses: 3 });
    expect(rangeResult.props.versesResponse.pagesLookup).toBe(rangeLookup);
    expect((rangeVerses as any).metaData).toBeUndefined();
  });

  it('does not mutate frozen versesResponse in juz, rub, and hizb pages', async () => {
    const frozenLookup = createFrozenLookup('1:1', '1:7');
    const frozenJuz = createFrozenVersesResponse('1:1');
    const frozenRub = createFrozenVersesResponse('1:1');
    const frozenHizb = createFrozenVersesResponse('1:1');

    mockGetPagesLookup.mockResolvedValue(frozenLookup);
    mockGetJuzVerses.mockResolvedValue(frozenJuz);
    mockGetRubVerses.mockResolvedValue(frozenRub);
    mockGetHizbVerses.mockResolvedValue(frozenHizb);

    const juzRes = (await getJuzStaticProps({ params: { juzId: '1' }, locale: 'en' })) as any;
    expect(juzRes.props.juzVerses).not.toBe(frozenJuz);
    expect(juzRes.props.juzVerses.metaData).toEqual({ numberOfVerses: 7 });
    expect(juzRes.props.juzVerses.pagesLookup).toBe(frozenLookup);
    expect((frozenJuz as any).metaData).toBeUndefined();

    const rubRes = (await getRubStaticProps({ params: { rubId: '1' }, locale: 'en' })) as any;
    expect(rubRes.props.rubVerses).not.toBe(frozenRub);
    expect(rubRes.props.rubVerses.metaData).toEqual({ numberOfVerses: 7 });
    expect(rubRes.props.rubVerses.pagesLookup).toBe(frozenLookup);
    expect((frozenRub as any).metaData).toBeUndefined();

    const hizbRes = (await getHizbStaticProps({ params: { hizbId: '1' }, locale: 'en' })) as any;
    expect(hizbRes.props.hizbVerses).not.toBe(frozenHizb);
    expect(hizbRes.props.hizbVerses.metaData).toEqual({ numberOfVerses: 7 });
    expect(hizbRes.props.hizbVerses.pagesLookup).toBe(frozenLookup);
    expect((frozenHizb as any).metaData).toBeUndefined();
  });
});
