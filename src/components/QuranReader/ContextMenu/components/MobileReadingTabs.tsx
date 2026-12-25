import React from 'react';

import classNames from 'classnames';

import styles from '../styles/MobileReadingTabs.module.scss';

import useReadingPreferenceSwitcher, {
  SwitcherContext,
} from '@/hooks/useReadingPreferenceSwitcher';
import ReadingModeIcon from '@/public/icons/reading-mode.svg';
import VerseByVerseIcon from '@/public/icons/verse-by-verse.svg';
import { TestId } from '@/tests/test-ids';
import { logValueChange } from '@/utils/eventLogger';
import isInReadingMode from '@/utils/readingPreference';
import { ReadingPreference } from 'types/QuranReader';

interface MobileReadingTabsProps {
  t: (key: string) => string;
}

/**
 * Mobile-specific tabs for switching between reading preferences.
 * Appears only on mobile breakpoints when the navbar is visible.
 *
 * @param {MobileReadingTabsProps} props
 * @returns {JSX.Element}
 */
const MobileReadingTabs: React.FC<MobileReadingTabsProps> = ({ t }): JSX.Element => {
  const { readingPreference, switchReadingPreference } = useReadingPreferenceSwitcher({
    context: SwitcherContext.MobileTabs,
  });

  const isReadingMode = isInReadingMode(readingPreference);
  const isVerseByVerseSelected = readingPreference === ReadingPreference.Translation;

  const handleVerseByVerseClick = (): void => {
    if (isVerseByVerseSelected) return;
    logValueChange(
      'mobile_tabs_reading_preference',
      readingPreference,
      ReadingPreference.Translation,
    );
    switchReadingPreference(ReadingPreference.Translation);
  };

  const handleReadingClick = (): void => {
    if (isReadingMode) return;
    logValueChange('mobile_tabs_reading_preference', readingPreference, ReadingPreference.Reading);
    switchReadingPreference(ReadingPreference.Reading);
  };

  return (
    <div className={styles.container}>
      <div className={styles.tabsContainer} role="tablist">
        <button
          type="button"
          className={classNames(styles.tab, isVerseByVerseSelected && styles.selectedTab)}
          role="tab"
          id="verse-by-verse-tab"
          data-testid={TestId.TRANSLATION_TAB}
          data-is-selected={isVerseByVerseSelected}
          aria-selected={isVerseByVerseSelected}
          onClick={handleVerseByVerseClick}
        >
          <span className={styles.iconContainer} aria-hidden="true">
            <VerseByVerseIcon className={styles.icon} />
          </span>
          <span>{t('reading-preference.verse-by-verse')}</span>
        </button>

        <button
          type="button"
          className={classNames(styles.tab, isReadingMode && styles.selectedTab)}
          role="tab"
          id="reading-tab"
          data-testid={TestId.READING_TAB}
          data-is-selected={isReadingMode}
          aria-selected={isReadingMode}
          onClick={handleReadingClick}
        >
          <span className={styles.iconContainer} aria-hidden="true">
            <ReadingModeIcon className={styles.icon} />
          </span>
          <span>{t('reading-preference.reading')}</span>
        </button>
      </div>
    </div>
  );
};

export default MobileReadingTabs;
