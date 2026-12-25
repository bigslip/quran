import React, { useCallback, useMemo } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch, useSelector } from 'react-redux';
import useSWRImmutable from 'swr/immutable';

import styles from '../styles/QuickControls.module.scss';

import ChevronDownIcon from '@/icons/chevron-down.svg';
import { setIsSettingsDrawerOpen, setSettingsView, SettingsView } from '@/redux/slices/navbar';
import { selectSelectedTranslations } from '@/redux/slices/QuranReader/translations';
import { staticDataSWRConfig } from '@/utils/api';
import { makeTranslationsUrl } from '@/utils/apiPaths';
import { areArraysEqual } from '@/utils/array';
import { logEvent } from '@/utils/eventLogger';
import { getLocaleCodeByFullName, toLocalizedNumber } from '@/utils/locale';
import { getTranslationNativeName } from '@/utils/translationInfo';
import { fetcher } from 'src/api';
import { TranslationsResponse } from 'types/ApiResponses';

export interface QuickTranslationPillProps {
  className?: string;
}

/**
 * Compact translation selector pill for the Illuminated Reader Header.
 * Displays the active translation language and translator name, opening
 * the Settings Drawer directly to the Translation selection view.
 *
 * @param {QuickTranslationPillProps} props
 * @returns {JSX.Element}
 */
const QuickTranslationPill: React.FC<QuickTranslationPillProps> = ({ className }): JSX.Element => {
  const { t, lang } = useTranslation('common');
  const dispatch = useDispatch();
  const selectedTranslations = useSelector(selectSelectedTranslations, areArraysEqual) as number[];

  const { data } = useSWRImmutable<TranslationsResponse>(
    makeTranslationsUrl(lang),
    fetcher,
    staticDataSWRConfig,
  );

  const translationDisplay = useMemo(() => {
    const translations = data?.translations ?? [];
    if (!selectedTranslations.length) {
      return {
        langCode: null,
        label: t('settings.no-translation-selected', undefined, {
          default: 'No translation selected',
        }),
        extraCount: 0,
      };
    }

    const matched = selectedTranslations
      .map((id) => translations.find((item) => item.id === id))
      .filter(Boolean);

    if (!matched.length) {
      return {
        langCode: lang.toUpperCase(),
        label: t('translations', undefined, { default: 'Translations' }),
        extraCount: 0,
      };
    }

    const primary = matched[0];
    const nativeName = getTranslationNativeName(primary);
    const derivedCode = getLocaleCodeByFullName(primary?.languageName) ?? lang;

    return {
      langCode: derivedCode.toUpperCase(),
      label: nativeName || t('translations', undefined, { default: 'Translations' }),
      extraCount: Math.max(0, matched.length - 1),
    };
  }, [data?.translations, lang, selectedTranslations, t]);

  const handleClick = useCallback((): void => {
    logEvent('context_menu_translation_pill_click');
    dispatch(setSettingsView(SettingsView.Translation));
    dispatch(setIsSettingsDrawerOpen(true));
  }, [dispatch]);

  const formattedLabel = translationDisplay.langCode
    ? `${translationDisplay.langCode} (${translationDisplay.label})`
    : translationDisplay.label;

  const extraSuffix =
    translationDisplay.extraCount > 0
      ? ` +${toLocalizedNumber(translationDisplay.extraCount, lang)}`
      : '';

  return (
    <button
      type="button"
      className={classNames(styles.desktopOnlyControl, styles.translationPill, className)}
      onClick={handleClick}
      aria-label={`${t('reader.header.translation-selector', undefined, {
        default: 'Select translation',
      })}: ${formattedLabel}${extraSuffix}`}
      title={`${formattedLabel}${extraSuffix}`}
      data-testid="quick-translation-pill"
    >
      <span className={styles.translationLabel}>
        {translationDisplay.langCode ? (
          <>
            <span className={styles.translationLangBadge}>{translationDisplay.langCode}</span>
            {` (${translationDisplay.label})${extraSuffix}`}
          </>
        ) : (
          `${translationDisplay.label}${extraSuffix}`
        )}
      </span>
      <span className={styles.translationChevron} aria-hidden="true">
        <ChevronDownIcon />
      </span>
    </button>
  );
};

export default QuickTranslationPill;
