import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';

import styles from '../styles/QuickControls.module.scss';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import AutoIcon from '@/icons/auto.svg';
import MoonIcon from '@/icons/moon-outline.svg';
import SunIcon from '@/icons/sun-outline.svg';
import SunsetIcon from '@/icons/sunset.svg';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { selectTheme, setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import { logValueChange } from '@/utils/eventLogger';
import PreferenceGroup from 'types/auth/PreferenceGroup';

export interface QuickThemeToggleProps {
  className?: string;
}

const THEME_ICONS: Record<ThemeType, JSX.Element> = {
  [ThemeType.Light]: <SunIcon />,
  [ThemeType.Dark]: <MoonIcon />,
  [ThemeType.Sepia]: <SunsetIcon />,
  [ThemeType.Auto]: <AutoIcon />,
};

/**
 * Determine the next theme in the Light -> Dark -> Sepia -> Light cycle.
 * When starting from Auto, pick the opposite of the current OS color scheme
 * so the first click always yields a visible transition.
 *
 * @param {ThemeType} currentTheme
 * @returns {ThemeType}
 */
export const getNextCycleTheme = (currentTheme: ThemeType): ThemeType => {
  if (currentTheme === ThemeType.Light) return ThemeType.Dark;
  if (currentTheme === ThemeType.Dark) return ThemeType.Sepia;
  if (currentTheme === ThemeType.Sepia) return ThemeType.Light;

  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? ThemeType.Light : ThemeType.Dark;
};

/**
 * Compact quick-cycle theme button (Light / Dark / Sepia) for the Illuminated Reader Header.
 *
 * @param {QuickThemeToggleProps} props
 * @returns {JSX.Element}
 */
const QuickThemeToggle: React.FC<QuickThemeToggleProps> = ({ className }): JSX.Element => {
  const { t } = useTranslation('common');
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme, shallowEqual);
  const {
    actions: { onSettingsChange },
  } = usePersistPreferenceGroup();

  const currentThemeType = theme?.type ?? ThemeType.Auto;

  const handleCycleTheme = useCallback((): void => {
    const nextTheme = getNextCycleTheme(currentThemeType);
    logValueChange('context_menu_theme', currentThemeType, nextTheme);
    onSettingsChange(
      'type',
      nextTheme,
      setTheme(nextTheme),
      setTheme(currentThemeType),
      PreferenceGroup.THEME,
    );
    if (nextTheme !== currentThemeType) {
      dispatch(resetLoadedFontFaces());
    }
  }, [currentThemeType, dispatch, onSettingsChange]);

  const currentThemeLabel = t(`themes.${currentThemeType}`, undefined, {
    default: currentThemeType,
  });
  const ariaLabel = t(
    'reader.header.switch-theme',
    { theme: currentThemeLabel },
    { default: `Switch theme (current: ${currentThemeLabel})` },
  );

  return (
    <button
      type="button"
      className={classNames(styles.iconActionButton, className)}
      onClick={handleCycleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      data-testid="quick-theme-toggle"
      data-theme-type={currentThemeType}
    >
      {THEME_ICONS[currentThemeType]}
    </button>
  );
};

export default QuickThemeToggle;
