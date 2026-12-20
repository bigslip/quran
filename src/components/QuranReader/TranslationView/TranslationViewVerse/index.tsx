/* eslint-disable max-lines */
import React, { useCallback } from 'react';

import styles from '../TranslationView.module.scss';
import TranslationViewCellSkeleton from '../TranslationViewCellSkeleton';

import useDedupedFetchVerse from './hooks/useDedupedFetchVerse';
import TranslationPageVerse from './TranslationPageVerse';

import Error from '@/components/Error';
import QuranReaderStyles from '@/redux/types/QuranReaderStyles';
import { QuranReaderDataType } from '@/types/QuranReader';
import { getMushafId } from '@/utils/api';
import { VersesResponse } from 'types/ApiResponses';
import Verse from 'types/Verse';

interface Props {
  quranReaderStyles: QuranReaderStyles;
  selectedTranslations: number[];
  setApiPageToVersesMap: React.Dispatch<React.SetStateAction<Record<number, Verse[]>>>;
  quranReaderDataType: QuranReaderDataType;
  wordByWordLocale: string;
  reciterId: number;
  resourceId: number | string;
  initialData: VersesResponse;
  verseIdx: number;
  totalVerses: number;
}

const TranslationViewVerse: React.FC<Props> = ({
  quranReaderDataType,
  wordByWordLocale,
  reciterId,
  resourceId,
  setApiPageToVersesMap,
  initialData,
  quranReaderStyles,
  selectedTranslations,
  verseIdx,
  totalVerses,
}) => {
  const mushafId = getMushafId(quranReaderStyles.quranFont, quranReaderStyles.mushafLines).mushaf;

  const {
    verse,
    isFirstVerseInPage = true,
    error,
    isValidating,
    mutate,
  } = useDedupedFetchVerse({
    verseIdx,
    quranReaderDataType,
    quranReaderStyles,
    wordByWordLocale,
    reciterId,
    resourceId,
    selectedTranslations,
    initialData,
    setApiPageToVersesMap,
    mushafId,
  });

  const onRetryClicked = useCallback(() => {
    mutate();
  }, [mutate]);

  if (!verse) {
    if (error && !isValidating) {
      if (!isFirstVerseInPage) {
        return null;
      }
      return (
        <div className={styles.container}>
          <Error error={error} onRetryClicked={onRetryClicked} />
        </div>
      );
    }
    return (
      <div className={styles.container}>
        <TranslationViewCellSkeleton />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <TranslationPageVerse
        isLastVerseInView={verseIdx + 1 === totalVerses}
        verse={verse}
        verseIdx={verseIdx}
        quranReaderStyles={quranReaderStyles}
      />
    </div>
  );
};

export default TranslationViewVerse;
