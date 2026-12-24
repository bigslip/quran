import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import {
  getDistinctTranslatedName,
  getRevelationPlaceLabel,
  META_SEPARATOR,
} from './codexDisplayUtils';
import styles from './MushafJuzSurahRow.module.scss';
import RubElHizbMarker from './RubElHizbMarker';
import SurahCalligraphy from './SurahCalligraphy';

import { toLocalizedNumber } from '@/utils/locale';

export interface MushafJuzSurahRowProps {
  chapterId: number;
  surahName: string;
  translatedSurahName?: string;
  versesCount: number;
  revelationPlace: string;
  isMinimalLayout?: boolean;
}

const MushafJuzSurahRow: React.FC<MushafJuzSurahRowProps> = ({
  chapterId,
  surahName,
  translatedSurahName,
  versesCount,
  revelationPlace,
  isMinimalLayout = false,
}): JSX.Element => {
  const { t, lang } = useTranslation('common');
  const localizedSurahNumber = toLocalizedNumber(chapterId, lang);
  const distinctTranslatedName = isMinimalLayout
    ? null
    : getDistinctTranslatedName(surahName, translatedSurahName);
  const revelationPlaceLabel = getRevelationPlaceLabel(revelationPlace, t);
  const localizedAyahs = `${toLocalizedNumber(versesCount, lang)} ${t('common:ayahs', null, {
    default: 'Ayahs',
  })}`;

  return (
    <div className={styles.row}>
      <RubElHizbMarker label={localizedSurahNumber} size="sm" className={styles.marker} />
      <div className={styles.body}>
        <div className={styles.titleLine}>
          <span className={styles.title} translate="no">
            {surahName}
          </span>
          {distinctTranslatedName && (
            <span className={styles.translatedName}>{distinctTranslatedName}</span>
          )}
        </div>
        <div className={styles.meta}>
          {revelationPlaceLabel}
          {META_SEPARATOR}
          {localizedAyahs}
        </div>
      </div>
      <SurahCalligraphy chapterId={chapterId} size="sm" className={styles.calligraphy} />
    </div>
  );
};

export default React.memo(MushafJuzSurahRow);
