import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MyApp from '@/pages/_app';

const BUILD_INFO_KEY = '__BUILD_INFO__';

const mockRouter = {
  locale: 'en' as string | undefined,
  events: { on: vi.fn(), off: vi.fn() },
};

vi.mock('next/head', () => ({
  default: ({ children }: { children: React.ReactNode }) =>
    React.createElement('div', { id: 'next-head' }, children),
}));
vi.mock('next/router', () => ({ useRouter: () => mockRouter }));
vi.mock('@radix-ui/react-direction', () => ({
  DirectionProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@radix-ui/react-tooltip', () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/components/AppContent/AppContent', () => ({ default: () => null }));
vi.mock('@/components/Fonts/FontPreLoader', () => ({ default: () => null }));
vi.mock('@/components/Onboarding/OnboardingProvider', () => ({
  OnboardingProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/components/SessionIncrementor', () => ({ default: () => null }));
vi.mock('@/components/ThirdPartyScripts/ThirdPartyScripts', () => ({ default: () => null }));
vi.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/dls/Toast/ToastProvider', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/redux/Provider', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('src/styles/ThemeProvider', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('src/xstate/AudioPlayerMachineContext', () => ({
  AudioPlayerMachineProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/utils/css', () => ({ logAndRedirectUnsupportedLogicalCSS: vi.fn() }));
vi.mock('@/utils/gtag', () => ({ pageView: vi.fn() }));

const DummyPage = () => <div data-testid="dummy-page" />;

const renderMyApp = () => render(<MyApp Component={DummyPage} pageProps={{ chaptersData: {} }} />);

beforeEach(() => {
  mockRouter.locale = 'en';
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
  delete (window as unknown as Record<string, unknown>)[BUILD_INFO_KEY];
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('MyApp <html lang> and dir sync', () => {
  it('sets initial lang and dir for en and fa', () => {
    const { rerender } = renderMyApp();
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');

    mockRouter.locale = 'fa';
    rerender(<MyApp Component={DummyPage} pageProps={{ chaptersData: {} }} />);
    expect(document.documentElement.lang).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('updates lang across same-direction locale switches', () => {
    const { rerender } = renderMyApp();
    const sequence: Array<[string, string]> = [
      ['fa', 'rtl'],
      ['ar', 'rtl'],
      ['ur', 'rtl'],
      ['th', 'ltr'],
      ['en', 'ltr'],
    ];
    sequence.forEach(([locale, expectedDir]) => {
      mockRouter.locale = locale;
      rerender(<MyApp Component={DummyPage} pageProps={{ chaptersData: {} }} />);
      expect(document.documentElement.lang).toBe(locale);
      expect(document.documentElement.dir).toBe(expectedDir);
    });
  });
});

describe('MyApp __BUILD_INFO__ serialization', () => {
  it('safely serializes malicious env strings and unset env', () => {
    const xssPayload = '</script><script>alert("xss")</script>\\line\nbreak\u2028para';
    const prevEnv = process.env.NEXT_PUBLIC_APP_ENV;
    vi.stubEnv('NEXT_PUBLIC_BUILD_DATE', '2026-11-25T00:00:00Z');
    vi.stubEnv('NEXT_PUBLIC_COMMIT_HASH', xssPayload);
    vi.stubEnv('NEXT_PUBLIC_APP_VERSION', '1.2.3');
    delete process.env.NEXT_PUBLIC_APP_ENV;

    renderMyApp();
    if (prevEnv !== undefined) {
      process.env.NEXT_PUBLIC_APP_ENV = prevEnv;
    }

    const script = document.querySelector('#next-head script');
    const code = script?.innerHTML ?? '';

    expect(code).not.toContain('</script>');
    expect(code).toContain('\\u003c/script\\u003e');
    expect(code).not.toContain('"undefined"');

    // eslint-disable-next-line no-new-func
    new Function(code)();
    expect((window as unknown as Record<string, unknown>)[BUILD_INFO_KEY]).toEqual({
      date: '2026-11-25T00:00:00Z',
      hash: xssPayload,
      version: '1.2.3',
      env: '',
    });
  });
});
