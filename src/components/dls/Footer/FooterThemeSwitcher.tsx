import React, { useCallback, useMemo } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';

import { PopoverMenu, PopoverMenuExpandDirection } from '../PopoverMenu/PopoverMenu';

import styles from './FooterThemeSwitcher.module.scss';

import { themeIcons } from '@/components/Navbar/SettingsDrawer/ThemeSection';
import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import CheckIcon from '@/icons/check.svg';
import ChevronDownIcon from '@/icons/chevron-down.svg';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { selectTheme, setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import PreferenceGroup from '@/types/auth/PreferenceGroup';
import { logEvent, logValueChange } from '@/utils/eventLogger';

export interface FooterThemeSwitcherProps {
  className?: string;
}

const THEME_FALLBACK_LABELS: Record<ThemeType, string> = {
  [ThemeType.Auto]: 'Auto',
  [ThemeType.Light]: 'Light',
  [ThemeType.Sepia]: 'Sepia',
  [ThemeType.Dark]: 'Dark',
};

const SWATCH_CLASS_MAP: Record<ThemeType, string> = {
  [ThemeType.Auto]: styles.swatchAuto,
  [ThemeType.Light]: styles.swatchLight,
  [ThemeType.Sepia]: styles.swatchSepia,
  [ThemeType.Dark]: styles.swatchDark,
};

const FooterThemeSwitcher = ({ className }: FooterThemeSwitcherProps): React.ReactElement => {
  const { t } = useTranslation('common');
  const {
    actions: { onSettingsChange },
    isLoading,
  } = usePersistPreferenceGroup();
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme, shallowEqual);

  const activeThemeType = theme?.type ?? ThemeType.Auto;

  const themes = useMemo(
    () =>
      Object.values(ThemeType).map((themeValue) => ({
        label: t(`themes.${themeValue}`, null, { default: THEME_FALLBACK_LABELS[themeValue] }),
        value: themeValue,
      })),
    [t],
  );

  const handleOpenChange = useCallback((open: boolean): void => {
    logEvent(open ? 'footer_theme_selector_open' : 'footer_theme_selector_close');
  }, []);

  const handleThemeSelected = useCallback(
    (value: ThemeType): void => {
      if (value === activeThemeType) {
        return;
      }
      logValueChange('theme', activeThemeType, value);
      onSettingsChange(
        'type',
        value,
        setTheme(value),
        setTheme(activeThemeType),
        PreferenceGroup.THEME,
      );
      dispatch(resetLoadedFontFaces());
    },
    [activeThemeType, dispatch, onSettingsChange],
  );

  const activeThemeLabel = t(`themes.${activeThemeType}`, null, {
    default: THEME_FALLBACK_LABELS[activeThemeType],
  });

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
          disabled={isLoading}
          aria-busy={isLoading}
        >
          <span
            className={classNames(styles.triggerSwatch, SWATCH_CLASS_MAP[activeThemeType])}
            aria-hidden="true"
            data-testid={`theme-swatch-${activeThemeType}`}
          />
          <span className={styles.textStack}>
            <span className={styles.eyebrow}>{t('theme', null, { default: 'Theme' })}</span>
            <span className={styles.value}>{activeThemeLabel}</span>
          </span>
          <span className={styles.chevron} aria-hidden="true">
            <ChevronDownIcon />
          </span>
        </button>
      }
    >
      {themes.map((option) => {
        const isSelected = option.value === activeThemeType;
        return (
          <PopoverMenu.Item
            className={styles.menuItem}
            isSelected={isSelected}
            shouldCloseMenuAfterClick
            key={option.value}
            onClick={() => handleThemeSelected(option.value)}
          >
            <span className={styles.menuItemLead}>
              <span
                className={classNames(styles.menuSwatch, SWATCH_CLASS_MAP[option.value])}
                aria-hidden="true"
              />
              <span className={styles.menuThemeIcon} aria-hidden="true">
                {themeIcons[option.value]}
              </span>
              <span className={styles.menuItemLabel}>{option.label}</span>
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

export default FooterThemeSwitcher;
