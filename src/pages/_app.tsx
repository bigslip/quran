import { useEffect } from 'react';

import { DirectionProvider } from '@radix-ui/react-direction';
import { TooltipProvider } from '@radix-ui/react-tooltip';
import Head from 'next/head';
import { useRouter } from 'next/router';

import AppContent from '@/components/AppContent/AppContent';
import FontPreLoader from '@/components/Fonts/FontPreLoader';
import { OnboardingProvider } from '@/components/Onboarding/OnboardingProvider';
import SessionIncrementor from '@/components/SessionIncrementor';
import ThirdPartyScripts from '@/components/ThirdPartyScripts/ThirdPartyScripts';
import { AuthProvider } from '@/contexts/AuthContext';
import ToastContainerProvider from '@/dls/Toast/ToastProvider';
import ReduxProvider from '@/redux/Provider';
import { API_HOST } from '@/utils/api';
import { logAndRedirectUnsupportedLogicalCSS } from '@/utils/css';
import * as gtag from '@/utils/gtag';
import { getDir } from '@/utils/locale';
import DataContext from 'src/contexts/DataContext';
import ThemeProvider from 'src/styles/ThemeProvider';
import { AudioPlayerMachineProvider } from 'src/xstate/AudioPlayerMachineContext';

import 'src/styles/reset.scss';
import 'src/styles/fonts.scss';
import 'src/styles/theme.scss';
import 'src/styles/global.scss';
import 'src/styles/variables.scss';

const escapeInlineScriptJson = (json: string): string =>
  json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

const getBuildInfoScript = (): string => {
  const buildInfo = {
    date: process.env.NEXT_PUBLIC_BUILD_DATE || '',
    hash: process.env.NEXT_PUBLIC_COMMIT_HASH || 'development',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '',
    env: process.env.NEXT_PUBLIC_APP_ENV || '',
  };

  return `window.__BUILD_INFO__ = ${escapeInlineScriptJson(JSON.stringify(buildInfo))};`;
};

function MyApp({ Component, pageProps }: { Component: any; pageProps: any }) {
  const router = useRouter();
  const { locale } = router;
  const resolvedLocale = locale ?? 'en';
  const languageDirection = getDir(resolvedLocale);

  useEffect(() => {
    const root = document.documentElement;

    // When switching between LTR/RTL locales, many off-canvas components use `[dir='rtl']`
    // transform overrides. If we flip `dir` while transitions are enabled, hidden drawers can
    // animate across the viewport (appearing to "open"). Disable transitions for 1 frame.
    const shouldDisableTransitions = root.dir !== languageDirection;
    if (shouldDisableTransitions) {
      root.dataset.disableTransitions = 'true';
    }

    root.dir = languageDirection;
    root.lang = resolvedLocale;
    logAndRedirectUnsupportedLogicalCSS();

    if (shouldDisableTransitions) {
      const raf = requestAnimationFrame(() => {
        delete root.dataset.disableTransitions;
      });
      return () => {
        cancelAnimationFrame(raf);
        delete root.dataset.disableTransitions;
      };
    }

    return undefined;
  }, [languageDirection, resolvedLocale]);

  useEffect(() => {
    const handleRouteChange = (url: string) => gtag.pageView(url);
    router.events.on('routeChangeComplete', handleRouteChange);
    return () => router.events.off('routeChangeComplete', handleRouteChange);
  }, [router.events]);

  return (
    <AuthProvider>
      <Head>
        <link rel="apple-touch-icon" sizes="192x192" href="/images/logo/Logo@192x192.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href={API_HOST} />
        <script
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: getBuildInfoScript(),
          }}
        />
      </Head>
      <FontPreLoader locale={resolvedLocale} />
      <DirectionProvider dir={languageDirection}>
        <TooltipProvider>
          <ToastContainerProvider>
            <DataContext.Provider value={pageProps.chaptersData}>
              <AudioPlayerMachineProvider>
                <ReduxProvider locale={resolvedLocale}>
                  <ThemeProvider>
                    <OnboardingProvider>
                      <AppContent Component={Component} pageProps={pageProps} />
                    </OnboardingProvider>
                  </ThemeProvider>
                  <SessionIncrementor />
                </ReduxProvider>
              </AudioPlayerMachineProvider>
            </DataContext.Provider>
          </ToastContainerProvider>
        </TooltipProvider>
      </DirectionProvider>
      <ThirdPartyScripts />
    </AuthProvider>
  );
}

export default MyApp;
