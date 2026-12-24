import React from 'react';

import { META_SEPARATOR, useCodexChapterDisplay } from './codexDisplayUtils';
import styles from './MushafCodexSpread.module.scss';
import RubElHizbMarker from './RubElHizbMarker';
import SurahCalligraphy from './SurahCalligraphy';

import Link from '@/dls/Link/Link';
import { getSurahNavigationUrl } from '@/utils/navigation';
import Chapter from 'types/Chapter';

export interface MushafCodexRowProps {
  chapter: Chapter;
  orderNumber?: number;
  isPreload?: boolean;
  onChapterClick?: (chapterId: string | number) => void;
}

const MushafCodexRow: React.FC<MushafCodexRowProps> = ({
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
      className={styles.ledgerRow}
      onClick={handleClick}
    >
      <RubElHizbMarker label={localizedNumber} size="sm" className={styles.rowMarker} />
      <div className={styles.rowBody}>
        <div className={styles.rowTitleLine}>
          <span className={styles.rowTitle} translate="no">
            {chapter.transliteratedName}
          </span>
          {translatedName && (
            <>
              <span className={styles.titleDash} aria-hidden="true">
                —
              </span>
              <span className={styles.rowTranslatedName}>{translatedName}</span>
            </>
          )}
        </div>
        <div className={styles.rowMeta}>
          {revelationPlaceLabel}
          {META_SEPARATOR}
          {localizedAyahCount} {ayahsLabel}
        </div>
      </div>
      <SurahCalligraphy chapterId={chapterId} size="md" className={styles.rowCalligraphy} />
    </Link>
  );
};

export default React.memo(MushafCodexRow);
