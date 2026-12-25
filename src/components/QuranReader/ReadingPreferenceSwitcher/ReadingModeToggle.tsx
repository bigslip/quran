import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import styles from './ReadingModeToggle.module.scss';

import useReadingPreferenceSwitcher, {
  SwitcherContext,
} from '@/hooks/useReadingPreferenceSwitcher';
import ReadingModeIcon from '@/public/icons/reading-mode.svg';
import ArabicIcon from '@/public/icons/reading.svg';
import TranslationIcon from '@/public/icons/translation-mode.svg';
import VerseByVerseIcon from '@/public/icons/verse-by-verse.svg';
import { selectLastUsedReadingMode } from '@/redux/slices/QuranReader/readingPreferences';
import { TestId } from '@/tests/test-ids';
import { logValueChange } from '@/utils/eventLogger';
import isInReadingMode from '@/utils/readingPreference';
import { ReadingPreference } from 'types/QuranReader';

interface ReadingModeToggleProps {
  isIconsOnly?: boolean;
  context?: SwitcherContext;
}

const ReadingModeToggle: React.FC<ReadingModeToggleProps> = ({
  isIconsOnly = false,
  context = SwitcherContext.ContextMenu,
}): JSX.Element => {
  const { t } = useTranslation('common');
  const { readingPreference, switchReadingPreference } = useReadingPreferenceSwitcher({
    context,
  });
  const lastUsedReadingMode = useSelector(selectLastUsedReadingMode);

  const isReadingMode = isInReadingMode(readingPreference);

  const handleModeChange = (newMode: ReadingPreference): void => {
    if (readingPreference === newMode) return;
    logValueChange(`${context}_reading_mode`, readingPreference, newMode);
    switchReadingPreference(newMode);
  };

  const isVerseByVerseSelected = readingPreference === ReadingPreference.Translation;
  const isArabicSelected = readingPreference === ReadingPreference.Reading;
  const isTranslationSelected = readingPreference === ReadingPreference.ReadingTranslation;

  return (
    <div
      id={context === SwitcherContext.ContextMenu ? 'reading-preference-switcher' : undefined}
      role="tablist"
      className={styles.container}
      aria-label={t('reading-preference.reading')}
    >
      <button
        type="button"
        role="tab"
        data-testid={TestId.TRANSLATION_BUTTON}
        data-is-selected={isVerseByVerseSelected}
        aria-selected={isVerseByVerseSelected}
        aria-label={isIconsOnly ? t('reading-preference.verse-by-verse') : undefined}
        className={classNames(styles.pill, {
          [styles.pillSelected]: isVerseByVerseSelected,
          [styles.pillUnselected]: !isVerseByVerseSelected,
        })}
        onClick={() => handleModeChange(ReadingPreference.Translation)}
      >
        <span className={styles.iconContainer} aria-hidden="true">
          <VerseByVerseIcon
            className={classNames(styles.icon, {
              [styles.iconSelected]: isVerseByVerseSelected,
              [styles.iconUnselected]: !isVerseByVerseSelected,
            })}
          />
        </span>
        {!isIconsOnly && (
          <span className={styles.label}>{t('reading-preference.verse-by-verse')}</span>
        )}
      </button>

      {!isReadingMode ? (
        <button
          type="button"
          role="tab"
          data-testid={TestId.READING_BUTTON}
          data-is-selected={isReadingMode}
          aria-selected={false}
          aria-label={isIconsOnly ? t('reading-preference.reading') : undefined}
          className={classNames(styles.pill, styles.pillUnselected)}
          onClick={() => handleModeChange(lastUsedReadingMode || ReadingPreference.Reading)}
        >
          <span className={styles.iconContainer} aria-hidden="true">
            <ReadingModeIcon className={classNames(styles.icon, styles.iconUnselected)} />
          </span>
          {!isIconsOnly && <span className={styles.label}>{t('reading-preference.reading')}</span>}
        </button>
      ) : (
        <div
          role="group"
          data-testid={TestId.READING_BUTTON}
          data-is-selected={isReadingMode}
          aria-label={t('reading-preference.reading')}
          className={styles.expandedPill}
        >
          <button
            type="button"
            role="tab"
            aria-selected={isArabicSelected}
            aria-label={isIconsOnly ? t('reading-preference.arabic') : undefined}
            className={classNames(styles.subOption, {
              [styles.subOptionSelected]: isArabicSelected,
            })}
            onClick={() => handleModeChange(ReadingPreference.Reading)}
          >
            <span className={styles.subOptionIconContainer} aria-hidden="true">
              <ArabicIcon
                className={classNames(styles.subOptionIcon, {
                  [styles.subOptionIconSelected]: isArabicSelected,
                  [styles.subOptionIconUnselected]: !isArabicSelected,
                })}
              />
            </span>
            {!isIconsOnly && (
              <span className={styles.subOptionLabel}>{t('reading-preference.arabic')}</span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isTranslationSelected}
            aria-label={isIconsOnly ? t('reading-preference.reading-translation') : undefined}
            className={classNames(styles.subOption, {
              [styles.subOptionSelected]: isTranslationSelected,
            })}
            onClick={() => handleModeChange(ReadingPreference.ReadingTranslation)}
          >
            <span className={styles.subOptionIconContainer} aria-hidden="true">
              <TranslationIcon
                className={classNames(styles.subOptionIcon, {
                  [styles.subOptionIconSelected]: isTranslationSelected,
                  [styles.subOptionIconUnselected]: !isTranslationSelected,
                })}
              />
            </span>
            {!isIconsOnly && (
              <span className={styles.subOptionLabel}>
                {t('reading-preference.reading-translation')}
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default ReadingModeToggle;
