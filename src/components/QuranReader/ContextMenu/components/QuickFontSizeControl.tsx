import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { shallowEqual, useSelector } from 'react-redux';

import styles from '../styles/QuickControls.module.scss';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import { selectReadingPreference } from '@/redux/slices/QuranReader/readingPreferences';
import {
  decreaseQuranTextFontScale,
  decreaseTranslationFontScale,
  increaseQuranTextFontScale,
  increaseTranslationFontScale,
  MAXIMUM_QURAN_FONT_STEP,
  MAXIMUM_TRANSLATIONS_FONT_STEP,
  MINIMUM_FONT_STEP,
  selectQuranReaderStyles,
} from '@/redux/slices/QuranReader/styles';
import { ReadingPreference } from '@/types/QuranReader';
import { logEvent, logValueChange } from '@/utils/eventLogger';
import PreferenceGroup from 'types/auth/PreferenceGroup';

export interface QuickFontSizeControlProps {
  className?: string;
}

/**
 * Quick A+ / A- font-size stepper for the Illuminated Reader Header.
 * Scales quranTextFontScale in Arabic Reading mode and scales both
 * quranTextFontScale and translationFontScale in lockstep in Translation modes.
 *
 * @param {QuickFontSizeControlProps} props
 * @returns {JSX.Element}
 */
const QuickFontSizeControl: React.FC<QuickFontSizeControlProps> = ({ className }): JSX.Element => {
  const { t } = useTranslation('common');
  const {
    actions: { onSettingsChange },
  } = usePersistPreferenceGroup();
  const { quranTextFontScale, translationFontScale } = useSelector(
    selectQuranReaderStyles,
    shallowEqual,
  );
  const readingPreference = useSelector(selectReadingPreference);

  const isLockstep = readingPreference !== ReadingPreference.Reading;

  const canIncreaseQuran = quranTextFontScale < MAXIMUM_QURAN_FONT_STEP;
  const canIncreaseTranslation = translationFontScale < MAXIMUM_TRANSLATIONS_FONT_STEP;
  const canIncrease = isLockstep ? canIncreaseQuran || canIncreaseTranslation : canIncreaseQuran;

  const canDecreaseQuran = quranTextFontScale > MINIMUM_FONT_STEP;
  const canDecreaseTranslation = translationFontScale > MINIMUM_FONT_STEP;
  const canDecrease = isLockstep ? canDecreaseQuran || canDecreaseTranslation : canDecreaseQuran;

  const handleIncrease = useCallback((): void => {
    if (!canIncrease) return;
    logEvent('context_menu_font_size_increased');

    if (canIncreaseQuran) {
      const nextQuranScale = quranTextFontScale + 1;
      logValueChange('font_scale', quranTextFontScale, nextQuranScale);
      onSettingsChange(
        'quranTextFontScale',
        nextQuranScale,
        increaseQuranTextFontScale(),
        decreaseQuranTextFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    }

    if (isLockstep && canIncreaseTranslation) {
      const nextTranslationScale = translationFontScale + 1;
      logValueChange('translation_font_scale', translationFontScale, nextTranslationScale);
      onSettingsChange(
        'translationFontScale',
        nextTranslationScale,
        increaseTranslationFontScale(),
        decreaseTranslationFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    }
  }, [
    canIncrease,
    canIncreaseQuran,
    canIncreaseTranslation,
    isLockstep,
    onSettingsChange,
    quranTextFontScale,
    translationFontScale,
  ]);

  const handleDecrease = useCallback((): void => {
    if (!canDecrease) return;
    logEvent('context_menu_font_size_decreased');

    if (canDecreaseQuran) {
      const nextQuranScale = quranTextFontScale - 1;
      logValueChange('font_scale', quranTextFontScale, nextQuranScale);
      onSettingsChange(
        'quranTextFontScale',
        nextQuranScale,
        decreaseQuranTextFontScale(),
        increaseQuranTextFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    }

    if (isLockstep && canDecreaseTranslation) {
      const nextTranslationScale = translationFontScale - 1;
      logValueChange('translation_font_scale', translationFontScale, nextTranslationScale);
      onSettingsChange(
        'translationFontScale',
        nextTranslationScale,
        decreaseTranslationFontScale(),
        increaseTranslationFontScale(),
        PreferenceGroup.QURAN_READER_STYLES,
      );
    }
  }, [
    canDecrease,
    canDecreaseQuran,
    canDecreaseTranslation,
    isLockstep,
    onSettingsChange,
    quranTextFontScale,
    translationFontScale,
  ]);

  return (
    <div
      role="group"
      aria-label={t('fonts.font-size', undefined, { default: 'Font size' })}
      className={classNames(styles.desktopOnlyControl, styles.fontStepperGroup, className)}
      data-testid="quick-font-size-control"
    >
      <button
        type="button"
        className={styles.fontStepperButton}
        onClick={handleIncrease}
        disabled={!canIncrease}
        aria-label={t('reader.header.increase-font-size', undefined, {
          default: 'Increase font size',
        })}
        data-testid="quick-font-size-increase"
      >
        {t('reader.header.font-increase-label', undefined, { default: 'A+' })}
      </button>
      <span className={styles.fontStepperDivider} aria-hidden="true" />
      <button
        type="button"
        className={styles.fontStepperButton}
        onClick={handleDecrease}
        disabled={!canDecrease}
        aria-label={t('reader.header.decrease-font-size', undefined, {
          default: 'Decrease font size',
        })}
        data-testid="quick-font-size-decrease"
      >
        {t('reader.header.font-decrease-label', undefined, { default: 'A-' })}
      </button>
    </div>
  );
};

export default QuickFontSizeControl;
