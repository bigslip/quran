import React from 'react';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import Footer from './Footer';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import useLanguageChange from '@/hooks/useLanguageChange';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import languages from '@/tests/mocks/languages';
import themeOptions from '@/tests/mocks/themes';
import PreferenceGroup from '@/types/auth/PreferenceGroup';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
const mockUseTranslation = vi.fn();
vi.mock('next-translate/useTranslation', () => ({ default: () => mockUseTranslation() }));
vi.mock('react-redux', () => ({
  shallowEqual: vi.fn(),
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));
vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({ default: vi.fn() }));
vi.mock('@/hooks/useLanguageChange', () => ({ default: vi.fn() }));
vi.mock('@/utils/eventLogger', () => ({ logEvent: vi.fn(), logValueChange: vi.fn() }));
vi.mock('@/components/Navbar/SettingsDrawer/ThemeSection', () => ({
  themeIcons: {
    auto: <span data-testid="icon-auto" />,
    light: <span data-testid="icon-light" />,
    dark: <span data-testid="icon-dark" />,
    sepia: <span data-testid="icon-sepia" />,
  },
}));
vi.mock('@/icons/chevron-down.svg', () => ({ default: () => <span data-testid="chevron" /> }));
vi.mock('@/icons/check.svg', () => ({ default: () => <span data-testid="check" /> }));
vi.mock('@/icons/globe.svg', () => ({ default: () => <span data-testid="globe" /> }));

const EN_TRANSLATIONS = new Map<string, string>([
  ['theme', 'Theme'],
  ['language', 'Language'],
  ['themes.auto', 'Auto'],
  ['themes.light', 'Light'],
  ['themes.dark', 'Dark'],
  ['themes.sepia', 'Sepia'],
]);

const translate = (key: string, ...args: unknown[]): string => {
  const options = args[1] as { default?: string } | undefined;
  return EN_TRANSLATIONS.get(key) ?? options?.default ?? key;
};

describe('Footer controls with real Radix PopoverMenu', () => {
  const dispatchMock = vi.fn();
  const onSettingsChangeMock = vi.fn();
  const onLanguageChangeMock = vi.fn();
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalPointerEvent = globalThis.PointerEvent;

  beforeAll(() => {
    const noop = (): void => {};
    globalThis.ResizeObserver = function MockResizeObserver() {
      return { observe: noop, unobserve: noop, disconnect: noop };
    } as unknown as typeof ResizeObserver;
    if (typeof globalThis.PointerEvent === 'undefined') {
      class MockPointerEvent extends MouseEvent {
        public pointerType: string;

        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerType = params.pointerType ?? 'mouse';
        }
      }
      globalThis.PointerEvent = MockPointerEvent as unknown as typeof PointerEvent;
    }
  });

  afterAll(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    globalThis.PointerEvent = originalPointerEvent;
  });

  beforeEach(() => {
    dispatchMock.mockReset();
    onSettingsChangeMock.mockReset();
    onLanguageChangeMock.mockReset().mockResolvedValue(undefined);
    vi.mocked(useRouter).mockReturnValue({ pathname: '/', locale: 'en' } as ReturnType<
      typeof useRouter
    >);
    mockUseTranslation.mockReturnValue({ t: translate, lang: 'en' });
    vi.mocked(useDispatch).mockReturnValue(dispatchMock);
    vi.mocked(useSelector).mockReturnValue({ type: ThemeType.Auto });
    vi.mocked(usePersistPreferenceGroup).mockReturnValue({
      actions: {
        onSettingsChange: onSettingsChangeMock,
        onSettingsChangeWithoutDispatch: vi.fn(),
        onXstateSettingsChange: vi.fn(),
      },
      isLoading: false,
    });
    vi.mocked(useLanguageChange).mockReturnValue({
      isChangingLanguage: false,
      changingLocale: null,
      onLanguageChange: onLanguageChangeMock,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('opens FooterThemeSwitcher via Radix DropdownMenu, lists all 4 themes upward, and selects a theme', () => {
    render(<Footer />);
    const themeSlot = within(screen.getByRole('contentinfo')).getByTestId('theme-switcher');
    const triggerButton = within(themeSlot).getByRole('button');
    expect(triggerButton.getAttribute('aria-expanded')).toBe('false');

    fireEvent.pointerDown(triggerButton, { button: 0, ctrlKey: false });
    expect(triggerButton.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('menu').getAttribute('data-side')).toBe('top');
    themeOptions.forEach((themeLabel) => {
      expect(screen.getByRole('menuitem', { name: themeLabel })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('menuitem', { name: 'Dark' }));
    expect(onSettingsChangeMock).toHaveBeenCalledWith(
      'type',
      ThemeType.Dark,
      setTheme(ThemeType.Dark),
      setTheme(ThemeType.Auto),
      PreferenceGroup.THEME,
    );
    expect(dispatchMock).toHaveBeenCalledWith(resetLoadedFontFaces());
  });

  it('opens FooterLanguageSelector non-portalled inside data-testid="language-selector" and lists all expected languages', () => {
    render(<Footer />);
    const languageSlot = within(screen.getByRole('contentinfo')).getByTestId('language-selector');
    const triggerButton = within(languageSlot).getByRole('button');

    fireEvent.pointerDown(triggerButton, { button: 0, ctrlKey: false });
    expect(triggerButton.getAttribute('aria-expanded')).toBe('true');
    expect(within(languageSlot).getByRole('menu').getAttribute('data-side')).toBe('top');
    languages.forEach((languageName) => {
      expect(within(languageSlot).getByRole('menuitem', { name: languageName })).toBeTruthy();
    });

    fireEvent.click(within(languageSlot).getByRole('menuitem', { name: 'فارسی' }));
    expect(onLanguageChangeMock).toHaveBeenCalledWith('fa');
  });

  it('propagates RTL direction to Radix menus when locale is Persian (fa)', () => {
    vi.mocked(useRouter).mockReturnValue({ pathname: '/', locale: 'fa' } as ReturnType<
      typeof useRouter
    >);
    mockUseTranslation.mockReturnValue({ t: translate, lang: 'fa' });
    render(<Footer />);
    const languageSlot = within(screen.getByRole('contentinfo')).getByTestId('language-selector');
    const triggerButton = within(languageSlot).getByRole('button');

    fireEvent.pointerDown(triggerButton, { button: 0, ctrlKey: false });
    expect(within(languageSlot).getByRole('menu').getAttribute('dir')).toBe('rtl');
    expect(triggerButton.textContent).toContain('فارسی');
  });
});
