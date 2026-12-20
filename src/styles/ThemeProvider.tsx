import React, { useEffect } from 'react';

import { shallowEqual, useSelector } from 'react-redux';

import { RootState } from '@/redux/RootState';
import { selectTheme } from '@/redux/slices/theme';

interface ThemeProviderProps {
  children: React.ReactNode;
}

type PersistedRootState = RootState & {
  // eslint-disable-next-line @typescript-eslint/naming-convention
  _persist?: { rehydrated?: boolean };
};

const selectIsRehydrated = (state: PersistedRootState): boolean => {
  // eslint-disable-next-line no-underscore-dangle
  const persistMeta = state?._persist;
  return persistMeta ? Boolean(persistMeta.rehydrated) : true;
};

const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const theme = useSelector(selectTheme, shallowEqual);
  const isRehydrated = useSelector(selectIsRehydrated);

  useEffect(() => {
    // Before redux-persist finishes rehydrating, preserve any `data-theme` attribute
    // applied by the synchronous pre-paint bootstrap script in `_document.tsx` so we
    // never flash back to the SSR default (`auto`) for a frame.
    if (!isRehydrated && document.documentElement.hasAttribute('data-theme')) {
      return;
    }

    document.documentElement.setAttribute('data-theme', theme.type);
    document.body?.setAttribute('data-theme', theme.type);
  }, [theme.type, isRehydrated]);

  return <div>{children}</div>;
};

export default ThemeProvider;
