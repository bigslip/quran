/* eslint-disable react/no-multi-comp */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FooterThemeSwitcher from './FooterThemeSwitcher';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import PreferenceGroup from '@/types/auth/PreferenceGroup';
import { logEvent, logValueChange } from '@/utils/eventLogger';

vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('next-translate/useTranslation', () => ({ default: () => ({ t: (key: string) => key }) }));
vi.mock('react-redux', () => ({
  shallowEqual: vi.fn(),
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));
vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({ default: vi.fn() }));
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

let capturedOnOpenChange: ((open: boolean) => void) | undefined;

vi.mock('../PopoverMenu/PopoverMenu', () => {
  const PopoverMenuMock = ({
    trigger,
    children,
    onOpenChange,
  }: {
    trigger: React.ReactNode;
    children: React.ReactNode;
    onOpenChange?: (open: boolean) => void;
  }) => {
    capturedOnOpenChange = onOpenChange;
    return React.createElement('div', null, trigger, React.createElement('div', null, children));
  };
  PopoverMenuMock.Item = ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => React.createElement('button', { type: 'button', role: 'menuitem', onClick }, children);
  return {
    default: PopoverMenuMock,
    PopoverMenu: PopoverMenuMock,
    PopoverMenuExpandDirection: { TOP: 'top', RIGHT: 'right', BOTTOM: 'bottom', LEFT: 'left' },
  };
});

describe('FooterThemeSwitcher', () => {
  const dispatchMock = vi.fn();
  const onSettingsChangeMock = vi.fn();

  beforeEach(() => {
    capturedOnOpenChange = undefined;
    dispatchMock.mockReset();
    onSettingsChangeMock.mockReset();
    vi.mocked(logEvent).mockReset();
    vi.mocked(logValueChange).mockReset();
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
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('persists theme change and resets loaded font faces when switching themes', () => {
    // Arrange
    render(<FooterThemeSwitcher />);

    // Act
    fireEvent.click(screen.getByRole('menuitem', { name: 'themes.light' }));

    // Assert
    expect(logValueChange).toHaveBeenCalledWith('theme', ThemeType.Auto, ThemeType.Light);
    expect(onSettingsChangeMock).toHaveBeenCalledWith(
      'type',
      ThemeType.Light,
      setTheme(ThemeType.Light),
      setTheme(ThemeType.Auto),
      PreferenceGroup.THEME,
    );
    expect(dispatchMock).toHaveBeenCalledWith(resetLoadedFontFaces());
  });

  it('does not persist or reset loaded font faces when re-selecting the active theme', () => {
    // Arrange
    render(<FooterThemeSwitcher />);

    // Act
    fireEvent.click(screen.getByRole('menuitem', { name: 'themes.auto' }));

    // Assert
    expect(onSettingsChangeMock).not.toHaveBeenCalled();
    expect(dispatchMock).not.toHaveBeenCalled();
  });

  it('disables the trigger button and marks it busy while persisting', () => {
    // Arrange
    vi.mocked(usePersistPreferenceGroup).mockReturnValue({
      actions: {
        onSettingsChange: onSettingsChangeMock,
        onSettingsChangeWithoutDispatch: vi.fn(),
        onXstateSettingsChange: vi.fn(),
      },
      isLoading: true,
    });

    // Act
    render(<FooterThemeSwitcher />);

    // Assert
    const triggerButton = screen.getByRole('button', { name: /themes\.auto/i });
    expect(triggerButton.hasAttribute('disabled')).toBe(true);
    expect(triggerButton.getAttribute('aria-busy')).toBe('true');
  });

  it('renders decorative swatch orb and logs open and close events', () => {
    // Arrange
    render(<FooterThemeSwitcher />);
    const swatch = screen.getByTestId('theme-swatch-auto');

    // Act
    capturedOnOpenChange?.(true);
    capturedOnOpenChange?.(false);

    // Assert
    expect(swatch.getAttribute('aria-hidden')).toBe('true');
    expect(logEvent).toHaveBeenNthCalledWith(1, 'footer_theme_selector_open');
    expect(logEvent).toHaveBeenNthCalledWith(2, 'footer_theme_selector_close');
  });
});
