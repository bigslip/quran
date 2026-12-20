import { useEffect, useState } from 'react';

import { shallowEqual, useSelector } from 'react-redux';

import { selectTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import ThemeTypeVariant from '@/redux/types/ThemeTypeVariant';
import isClient from '@/utils/isClient';

const getDarkThemePreferences = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

/**
 * Listens to the OS prefers-color-scheme media query and resolves the active
 * theme variant (`light` | `dark` | `sepia`) without causing SSR/client
 * hydration mismatches.
 *
 * @returns {{isDarkTheme: boolean, settingsTheme: {type: ThemeType}, themeVariant: ThemeTypeVariant}}
 */
const useThemeDetector = () => {
  // Start with `false` to match SSR output and sync with `matchMedia` in `useEffect`.
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const settingsTheme: { type: ThemeType } = useSelector(selectTheme, shallowEqual);

  const getThemeVariant = () => {
    if (settingsTheme.type === ThemeType.Auto) {
      return isDarkTheme ? ThemeType.Dark : ThemeType.Light;
    }
    return settingsTheme.type;
  };

  const themeVariant: ThemeTypeVariant = getThemeVariant();

  useEffect(() => {
    if (!isClient) {
      return undefined;
    }

    const darkThemeMediaQuery = getDarkThemePreferences();
    if (!darkThemeMediaQuery) {
      return undefined;
    }

    setIsDarkTheme(darkThemeMediaQuery.matches);

    const mediaQueryListener = (e: MediaQueryListEvent) => {
      setIsDarkTheme(e.matches);
    };

    darkThemeMediaQuery.addEventListener('change', mediaQueryListener);
    return () => darkThemeMediaQuery.removeEventListener('change', mediaQueryListener);
  }, []);

  return { isDarkTheme, settingsTheme, themeVariant };
};

export default useThemeDetector;
