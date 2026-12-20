/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { NextPage, GetStaticProps, GetStaticPaths } from 'next';
import useTranslation from 'next-translate/useTranslation';

import { getChapterIdBySlug, getChapterVerses, getPagesLookup, getRangeVerses } from '@/api';
import NextSeoWrapper from '@/components/NextSeoWrapper';
import QuranReader from '@/components/QuranReader';
import ChapterJsonLd from '@/components/seo/ChapterJsonLd';
import { getChapterOgImageUrl } from '@/lib/og';
import { logErrorToSentry } from '@/lib/sentry';
import { getQuranReaderStylesInitialState } from '@/redux/defaultSettings/util';
import { QuranReaderDataType } from '@/types/QuranReader';
import { getDefaultWordFields, getMushafId } from '@/utils/api';
import { getAllChaptersData, getChapterData, getChapterIdBySlugOrId } from '@/utils/chapter';
import {
  toLocalizedNumber,
  getLocaleName,
  getLanguageAlternates,
  toLocalizedVerseKey,
} from '@/utils/locale';
import {
  getCanonicalUrl,
  getRangesNavigationUrl,
  getSurahNavigationUrl,
  getVerseNavigationUrl,
} from '@/utils/navigation';
import { formatStringNumber } from '@/utils/number';
import { getSurahSeoTitle, isAyatulKursi } from '@/utils/seo';
import {
  REVALIDATION_PERIOD_ON_ERROR_SECONDS,
  ONE_WEEK_REVALIDATION_PERIOD_SECONDS,
} from '@/utils/staticPageGeneration';
import { isRangesStringValid, isValidChapterId, isValidVerseKey } from '@/utils/validator';
import {
  getChapterNumberFromKey,
  getVerseNumberFromKey,
  getVerseAndChapterNumbersFromKey,
} from '@/utils/verse';
import { parseVerseRange, generateVerseKeysBetweenTwoVerseKeys } from '@/utils/verseKeys';
import { ChapterResponse, VersesResponse, PagesLookUpResponse } from 'types/ApiResponses';
import ChaptersData from 'types/ChaptersData';

type ChapterProps = {
  chapterResponse?: ChapterResponse;
  versesResponse?: VersesResponse;
  quranReaderDataType: QuranReaderDataType;
  chaptersData: ChaptersData;
};

const Chapter: NextPage<ChapterProps> = ({
  chapterResponse,
  versesResponse,
  quranReaderDataType,
}) => {
  const isRange = quranReaderDataType === QuranReaderDataType.Ranges;
  const isChapter = quranReaderDataType === QuranReaderDataType.Chapter;
  const { t, lang } = useTranslation('common');

  const getTitle = () => {
    if (isRange) {
      return `${toLocalizedVerseKey(
        versesResponse.pagesLookup.lookupRange.from,
        lang,
      )}-${toLocalizedVerseKey(versesResponse.pagesLookup.lookupRange.to, lang)}`;
    }
    if (isChapter) {
      return `${toLocalizedNumber(1, lang)}-${toLocalizedNumber(
        chapterResponse.chapter.versesCount,
        lang,
      )}`;
    }
    const { verseNumber } = versesResponse.verses[0];
    // if it's Ayatul Kursi
    if (isAyatulKursi(chapterResponse.chapter.id as string, verseNumber)) {
      return t('quran-reader:ayatul-kursi');
    }
    return `${toLocalizedNumber(verseNumber, lang)}`;
  };

  const getPath = () => {
    if (isRange) {
      return getRangesNavigationUrl(
        versesResponse.pagesLookup.lookupRange.from,
        versesResponse.pagesLookup.lookupRange.to,
      );
    }
    if (isChapter) {
      return getSurahNavigationUrl(chapterResponse.chapter.slug);
    }
    const { verseNumber } = versesResponse.verses[0];
    // if it's Ayatul Kursi
    if (isAyatulKursi(chapterResponse.chapter.id as string, verseNumber)) {
      return '/ayatul-kursi';
    }
    return getVerseNavigationUrl(chapterResponse.chapter.slug, verseNumber.toString());
  };
  const path = getPath();
  const canonicalUrl = getCanonicalUrl(lang, path);

  const getSEOTitle = () => {
    if (isRange) return getTitle();
    return getSurahSeoTitle({
      chapter: chapterResponse.chapter,
      lang,
      isChapter,
      verseNumber: !isChapter ? versesResponse?.verses?.[0]?.verseNumber : undefined,
      isAyatulKursi: isAyatulKursi(
        chapterResponse.chapter.id as string,
        versesResponse?.verses?.[0]?.verseNumber,
      ),
    });
  };

  const getOGImage = () => {
    if (isRange) {
      return getChapterOgImageUrl({
        chapterId: versesResponse.verses[0]?.chapterId,
        verseNumber: versesResponse.verses[0]?.verseNumber,
        locale: lang,
      });
    }
    return getChapterOgImageUrl({
      chapterId: chapterResponse.chapter.id,
      verseNumber: !isChapter ? versesResponse.verses[0]?.verseNumber : undefined,
      locale: lang,
    });
  };

  const getDescription = () => {
    if (isRange) {
      return t('chapter:ranges-meta-desc', {
        rangeFrom: toLocalizedVerseKey(versesResponse.pagesLookup.lookupRange.from, lang),
        rangeTo: toLocalizedVerseKey(versesResponse.pagesLookup.lookupRange.to, lang),
      });
    }
    return !isChapter
      ? versesResponse.verses[0]?.textImlaeiSimple
      : t('chapter:meta-description', {
          transliteratedName: chapterResponse.chapter.transliteratedName,
          translatedName: chapterResponse.chapter.translatedName as string,
          revelationPlace: t(`surah-info:${chapterResponse.chapter.revelationPlace}`),
          chapterOrder: toLocalizedNumber(Number(chapterResponse.chapter.id), lang),
          localeName: getLocaleName(lang),
          versesCount: toLocalizedNumber(chapterResponse.chapter.versesCount, lang),
        });
  };

  return (
    <>
      <NextSeoWrapper
        title={getSEOTitle()}
        titleTemplate="%s"
        canonical={canonicalUrl}
        image={getOGImage()}
        imageWidth={1200}
        imageHeight={630}
        description={getDescription()}
        languageAlternates={getLanguageAlternates(path)}
      />
      {chapterResponse?.chapter && (
        <ChapterJsonLd chapter={chapterResponse.chapter} lang={lang} currentPath={path} />
      )}
      <QuranReader
        initialData={versesResponse}
        id={
          isRange
            ? `${versesResponse.pagesLookup?.lookupRange?.from}-${versesResponse.pagesLookup?.lookupRange?.to}`
            : chapterResponse.chapter.id
        }
        quranReaderDataType={quranReaderDataType}
      />
    </>
  );
};

// TODO: this needs to be localized and also reflected in next-sitemap.js
const AYAH_KURSI_SLUGS = ['ayatul-kursi', 'آیت الکرسی'];

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  let chapterIdOrVerseKeyOrSlug = String(params.chapterId);
  const isAyahKursiSlug = AYAH_KURSI_SLUGS.includes(chapterIdOrVerseKeyOrSlug.toLowerCase());
  const chaptersData = await getAllChaptersData(locale);

  let isValidChapter = isValidChapterId(chapterIdOrVerseKeyOrSlug);
  const isValidRanges = isRangesStringValid(chaptersData, chapterIdOrVerseKeyOrSlug);

  // If a numeric chapter ID is passed directly (e.g. /1, /2), redirect permanently to its canonical slug
  if (isValidChapter) {
    const chapterData = getChapterData(chaptersData, chapterIdOrVerseKeyOrSlug);
    if (chapterData?.slug) {
      return {
        redirect: {
          destination: getSurahNavigationUrl(chapterData.slug),
          permanent: true,
        },
      };
    }
  }

  // If a single verse key is passed directly at root level (e.g. /2:255), redirect to its canonical URL
  if (isValidVerseKey(chaptersData, chapterIdOrVerseKeyOrSlug)) {
    const [extractedChapterId, verseNumber] =
      getVerseAndChapterNumbersFromKey(chapterIdOrVerseKeyOrSlug);
    const chapterData = getChapterData(chaptersData, extractedChapterId);
    if (chapterData?.slug) {
      if (isAyatulKursi(extractedChapterId, Number(verseNumber))) {
        return {
          redirect: {
            destination: '/ayatul-kursi',
            permanent: true,
          },
        };
      }
      return {
        redirect: {
          destination: getVerseNavigationUrl(chapterData.slug, verseNumber),
          permanent: true,
        },
      };
    }
  }

  // initialize the value as if it's chapter
  let chapterId = chapterIdOrVerseKeyOrSlug;
  if (
    !isValidRanges &&
    !isValidChapter &&
    !isValidVerseKey(chaptersData, chapterIdOrVerseKeyOrSlug)
  ) {
    // if the value is a slug of Ayatul Kursi
    if (isAyahKursiSlug) {
      chapterIdOrVerseKeyOrSlug = '2:255';
    } else {
      // In-memory synchronous slug lookup first before network call
      const localChapterId = getChapterIdBySlugOrId(chaptersData, chapterIdOrVerseKeyOrSlug);
      const resolvedChapterId =
        localChapterId || (await getChapterIdBySlug(chapterIdOrVerseKeyOrSlug, locale));

      if (!resolvedChapterId) {
        return { notFound: true };
      }
      chapterId = resolvedChapterId;
      isValidChapter = true;
    }
  }
  const defaultMushafId = getMushafId(
    getQuranReaderStylesInitialState(locale).quranFont,
    getQuranReaderStylesInitialState(locale).mushafLines,
  ).mushaf;
  // common API params between a chapter and the verse key.
  let apiParams = {
    ...getDefaultWordFields(getQuranReaderStylesInitialState(locale).quranFont),
    mushaf: defaultMushafId,
  };
  let numberOfVerses = 1;
  let pagesLookupResponse: PagesLookUpResponse | null = null;
  try {
    // if it's a range of verses e.g. 2:255-2:256
    if (isValidRanges) {
      const [{ verseKey: fromVerseKey }, { verseKey: toVerseKey }] =
        parseVerseRange(chapterIdOrVerseKeyOrSlug);
      pagesLookupResponse = await getPagesLookup({
        mushaf: defaultMushafId,
        from: fromVerseKey,
        to: toVerseKey,
      });
      numberOfVerses = generateVerseKeysBetweenTwoVerseKeys(
        chaptersData,
        pagesLookupResponse.lookupRange.from,
        pagesLookupResponse.lookupRange.to,
      ).length;
      const firstPageOfRange = Object.keys(pagesLookupResponse.pages)[0];
      const firstPageOfChapterLookup = pagesLookupResponse.pages[firstPageOfRange];
      const versesResponse = await getRangeVerses(locale, {
        ...apiParams,
        ...{
          perPage: 'all',
          from: firstPageOfChapterLookup.from,
          to: firstPageOfChapterLookup.to,
        },
      });
      const metaData = { numberOfVerses };
      const enrichedVersesResponse: VersesResponse = {
        ...versesResponse,
        metaData,
        pagesLookup: pagesLookupResponse,
      };

      return {
        props: {
          chaptersData,
          versesResponse: enrichedVersesResponse,
          quranReaderDataType: QuranReaderDataType.Ranges,
        },
        revalidate: ONE_WEEK_REVALIDATION_PERIOD_SECONDS, // chapters will be generated at runtime if not found in the cache, then cached for subsequent requests for 7 days.
      };
    }
    let versesResponse: VersesResponse;
    if (!isValidChapter) {
      const [extractedChapterId, verseNumber] =
        getVerseAndChapterNumbersFromKey(chapterIdOrVerseKeyOrSlug);
      chapterId = extractedChapterId;
      // only get 1 verse
      apiParams = { ...apiParams, ...{ page: verseNumber, perPage: 1 } };
      const [lookupRes, versesRes] = await Promise.all([
        getPagesLookup({
          chapterNumber: Number(chapterId),
          mushaf: defaultMushafId,
          from: chapterIdOrVerseKeyOrSlug,
          to: chapterIdOrVerseKeyOrSlug,
        }),
        getChapterVerses(formatStringNumber(chapterId), locale, apiParams),
      ]);
      pagesLookupResponse = lookupRes;
      versesResponse = versesRes;
    } else {
      // if it's a chapter
      pagesLookupResponse = await getPagesLookup({
        chapterNumber: Number(chapterId),
        mushaf: defaultMushafId,
      });
      numberOfVerses = generateVerseKeysBetweenTwoVerseKeys(
        chaptersData,
        pagesLookupResponse.lookupRange.from,
        pagesLookupResponse.lookupRange.to,
      ).length;

      const firstPageOfChapter = Object.keys(pagesLookupResponse.pages)[0];
      const firstPageOfChapterLookup = pagesLookupResponse.pages[firstPageOfChapter];

      const fromVerseNumber =
        getChapterNumberFromKey(firstPageOfChapterLookup.from) === Number(chapterId)
          ? getVerseNumberFromKey(firstPageOfChapterLookup.from)
          : getVerseNumberFromKey(pagesLookupResponse.lookupRange.from);

      const toVerseNumber =
        getChapterNumberFromKey(firstPageOfChapterLookup.to) === Number(chapterId)
          ? getVerseNumberFromKey(firstPageOfChapterLookup.to)
          : getVerseNumberFromKey(pagesLookupResponse.lookupRange.to);

      apiParams = {
        ...apiParams,
        ...{
          perPage: 'all',
          from: fromVerseNumber,
          to: toVerseNumber,
        },
      };
      versesResponse = await getChapterVerses(formatStringNumber(chapterId), locale, apiParams);
    }
    if (!versesResponse?.verses || !versesResponse.verses.length) {
      return {
        notFound: true,
        revalidate: REVALIDATION_PERIOD_ON_ERROR_SECONDS,
      };
    }
    const metaData = { numberOfVerses };
    const enrichedVersesResponse: VersesResponse = {
      ...versesResponse,
      metaData,
      pagesLookup: pagesLookupResponse,
    };

    return {
      props: {
        chaptersData,
        chapterResponse: { chapter: { ...getChapterData(chaptersData, chapterId), id: chapterId } },
        versesResponse: enrichedVersesResponse,
        quranReaderDataType: isValidChapter
          ? QuranReaderDataType.Chapter
          : QuranReaderDataType.Verse,
      },
      revalidate: ONE_WEEK_REVALIDATION_PERIOD_SECONDS, // chapters will be generated at runtime if not found in the cache, then cached for subsequent requests for 7 days.
    };
  } catch (error) {
    logErrorToSentry(error, {
      transactionName: 'getStaticProps-ChapterPage',
      metadata: {
        chapterIdOrVerseKeyOrSlug: String(params.chapterId),
        locale,
      },
    });
    return {
      notFound: true,
      revalidate: REVALIDATION_PERIOD_ON_ERROR_SECONDS,
    };
  }
};

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [], // no pre-rendered chapters at build time.
  fallback: 'blocking', // will server-render pages on-demand if the path doesn't exist.
});

export default Chapter;
