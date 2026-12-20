import React, { useEffect } from 'react';

import { shallowEqual, useSelector } from 'react-redux';

import { selectTheme } from '@/redux/slices/theme';

interface ThemeProviderProps {
  children: React.ReactNode;
}

const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const theme = useSelector(selectTheme, shallowEqual);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.type);
    document.body?.setAttribute('data-theme', theme.type);
  }, [theme.type]);

  return <div>{children}</div>;
};

export default ThemeProvider;
