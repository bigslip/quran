import React, { useContext } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import styles from './ChapterHeader.module.scss';
import BismillahSection from './components/BismillahSection';
import ChapterEvent from './components/ChapterEvent';
import SurahInfoButton from './components/SurahInfoButton';
import TazhibSurahCartouche from './components/TazhibSurahCartouche';
import TranslationSettingsButton from './components/TranslationSettingsButton';
import ReadingModeActions from './ReadingModeActions';

import PlayChapterAudioButton from '@/components/QuranReader/PlayChapterAudioButton';
import DataContext from '@/contexts/DataContext';
import useChapterEvent from '@/hooks/useChapterEvent';
import useDirection from '@/hooks/useDirection';
import { selectReadingPreference } from '@/redux/slices/QuranReader/readingPreferences';
import Language from '@/types/Language';
import { getChapterData } from '@/utils/chapter';
import isInReadingMode from '@/utils/readingPreference';

interface ChapterHeaderProps {
  chapterId: string;
  isTranslationView: boolean;
  className?: string;
}

/**
 * The ChapterHeader component shown at the top of a Surah.
 * Renders the Illuminated Tazhib Surah Cartouche Banner, subtle SEO intro,
 * calm manuscript action strip, and Bismillah calligraphy.
 *
 * @param {ChapterHeaderProps} props
 * @returns {JSX.Element}
 */
const ChapterHeader: React.FC<ChapterHeaderProps> = ({
  chapterId,
  isTranslationView,
  className,
}): JSX.Element => {
  const { t, lang } = useTranslation('quran-reader');
  const chaptersData = useContext(DataContext);
  const chapterData = getChapterData(chaptersData, chapterId);
  const isArabic = lang === Language.AR;
  const direction = useDirection();
  const readingPreference = useSelector(selectReadingPreference);
  const { showEvent, title, description, ctaText, ctaLink } = useChapterEvent(chapterId);

  const isReadingMode = isInReadingMode(readingPreference);
  const transliteratedName = chapterData?.transliteratedName || '';

  return (
    <div dir={direction} className={styles.containerWrapper}>
      {showEvent && (
        <ChapterEvent title={title} description={description} ctaText={ctaText} ctaLink={ctaLink} />
      )}

      <div className={classNames(styles.container, className)}>
        <header className={styles.headerBanner} data-testid="chapter-header-card">
          <TazhibSurahCartouche chapterId={chapterId} chapterData={chapterData} />

          <p className={styles.seoIntro}>
            {t(
              'chapter-header-intro',
              { chapterName: transliteratedName },
              {
                default: `Read and listen to Surah ${transliteratedName} with translation, tafsir, audio recitation, word-by-word meaning, and transliteration.`,
              },
            )}
          </p>

          <div
            className={classNames(styles.topControls, {
              [styles.isVerseByVerseMode]: isTranslationView,
            })}
            data-testid="chapter-header-top-controls"
          >
            <div className={styles.primaryActions}>
              <div className={styles.headerPlayButton}>
                <PlayChapterAudioButton chapterId={Number(chapterId)} />
              </div>
              <SurahInfoButton chapterId={chapterId} />
            </div>

            <div className={styles.secondaryActions}>
              {isReadingMode ? <ReadingModeActions /> : <TranslationSettingsButton />}
            </div>
          </div>
        </header>

        <BismillahSection
          chapterId={chapterId}
          showTranslation={!isArabic}
          isTranslationView={isTranslationView}
        />
      </div>
    </div>
  );
};

export default React.memo(ChapterHeader);
