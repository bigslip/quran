import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import { PopoverMenu, PopoverMenuExpandDirection } from '../PopoverMenu/PopoverMenu';

import styles from './FooterLanguageSelector.module.scss';

import { ToastStatus, useToast } from '@/dls/Toast/Toast';
import useLanguageChange from '@/hooks/useLanguageChange';
import CheckIcon from '@/icons/check.svg';
import ChevronDownIcon from '@/icons/chevron-down.svg';
import GlobeIcon from '@/icons/globe.svg';
import { logEvent } from '@/utils/eventLogger';
import { getLocaleName } from '@/utils/locale';
import i18nConfig from 'i18n.json';

interface LanguageOption {
  label: string;
  value: string;
}

export interface FooterLanguageSelectorProps {
  className?: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = i18nConfig.locales.map((lng) => ({
  label: getLocaleName(lng),
  value: lng,
}));

const FooterLanguageSelector = ({ className }: FooterLanguageSelectorProps): React.ReactElement => {
  const { t, lang } = useTranslation('common');
  const { isChangingLanguage, onLanguageChange } = useLanguageChange();
  const toast = useToast();

  const handleOpenChange = useCallback((open: boolean): void => {
    logEvent(open ? 'footer_language_selector_open' : 'footer_language_selector_close');
  }, []);

  const handleSelectLanguage = useCallback(
    (locale: string): void => {
      onLanguageChange(locale).catch(() => {
        toast(
          t('error.general', null, {
            default: 'Something went wrong. Please try again.',
          }),
          { status: ToastStatus.Error },
        );
      });
    },
    [onLanguageChange, t, toast],
  );

  return (
    <PopoverMenu
      expandDirection={PopoverMenuExpandDirection.TOP}
      sideOffset={8}
      isPortalled={false}
      contentClassName={styles.menu}
      onOpenChange={handleOpenChange}
      trigger={
        <button
          type="button"
          className={classNames(styles.trigger, className)}
          disabled={isChangingLanguage}
          aria-busy={isChangingLanguage}
        >
          <span className={styles.medallion} aria-hidden="true">
            <GlobeIcon />
          </span>
          <span className={styles.textStack}>
            <span className={styles.eyebrow}>{t('language', null, { default: 'Language' })}</span>
            <span className={styles.value} lang={lang}>
              {getLocaleName(lang)}
            </span>
          </span>
          <span className={styles.chevron} aria-hidden="true">
            <ChevronDownIcon />
          </span>
        </button>
      }
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const isSelected = option.value === lang;
        return (
          <PopoverMenu.Item
            className={styles.menuItem}
            isSelected={isSelected}
            shouldCloseMenuAfterClick
            key={option.value}
            onClick={() => handleSelectLanguage(option.value)}
          >
            <span className={styles.menuItemLabel} lang={option.value}>
              {option.label}
            </span>
            {isSelected && (
              <span className={styles.activeCheck} aria-hidden="true">
                <CheckIcon />
              </span>
            )}
          </PopoverMenu.Item>
        );
      })}
    </PopoverMenu>
  );
};

export default FooterLanguageSelector;
