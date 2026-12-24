import React from 'react';

import { META_SEPARATOR, useCodexChapterDisplay } from './codexDisplayUtils';
import styles from './MushafCodexSpread.module.scss';
import RubElHizbMarker from './RubElHizbMarker';
import SurahCalligraphy from './SurahCalligraphy';

import Link from '@/dls/Link/Link';
import { getSurahNavigationUrl } from '@/utils/navigation';
import Chapter from 'types/Chapter';

export interface MushafCodexCardProps {
  chapter: Chapter;
  orderNumber?: number;
  isPreload?: boolean;
  onChapterClick?: (chapterId: string | number) => void;
}

const MushafCodexCard: React.FC<MushafCodexCardProps> = ({
  chapter,
  orderNumber,
  isPreload = false,
  onChapterClick,
}): JSX.Element => {
  const {
    chapterId,
    chapterTarget,
    localizedNumber,
    localizedAyahCount,
    translatedName,
    revelationPlaceLabel,
    ayahsLabel,
    handleClick,
  } = useCodexChapterDisplay(chapter, orderNumber, onChapterClick);

  return (
    <Link
      href={getSurahNavigationUrl(chapterTarget)}
      shouldPrefetch={isPreload}
      id={`surah-codex-${chapterId}`}
      data-testid={`surah-codex-item-${chapterId}`}
      className={styles.folioCard}
      onClick={handleClick}
    >
      <RubElHizbMarker label={localizedNumber} size="md" className={styles.cardMarker} />
      <div className={styles.cardBody}>
        <span className={styles.cardTitle} translate="no">
          {chapter.transliteratedName}
        </span>
        {translatedName && <span className={styles.cardTranslatedName}>{translatedName}</span>}
        <span className={styles.cardMeta}>
          {revelationPlaceLabel}
          {META_SEPARATOR}
          {localizedAyahCount} {ayahsLabel}
        </span>
      </div>
      <SurahCalligraphy chapterId={chapterId} size="md" className={styles.cardCalligraphy} />
    </Link>
  );
};

export default React.memo(MushafCodexCard);
