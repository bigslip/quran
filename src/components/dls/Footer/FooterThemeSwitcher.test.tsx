/* eslint-disable react/no-multi-comp */
import React from 'react';

import { TooltipProvider } from '@radix-ui/react-tooltip';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FooterThemeSwitcher from './FooterThemeSwitcher';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import { resetLoadedFontFaces } from '@/redux/slices/QuranReader/font-faces';
import { setTheme } from '@/redux/slices/theme';
import ThemeType from '@/redux/types/ThemeType';
import PreferenceGroup from '@/types/auth/PreferenceGroup';

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en' }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key }),
}));

vi.mock('react-redux', () => ({
  shallowEqual: vi.fn(),
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: vi.fn(),
}));

vi.mock('@/utils/eventLogger', () => ({
  logEvent: vi.fn(),
  logValueChange: vi.fn(),
}));

vi.mock('@/components/Navbar/SettingsDrawer/ThemeSection', () => ({
  themeIcons: {
    auto: <span data-testid="icon-auto" />,
    light: <span data-testid="icon-light" />,
    dark: <span data-testid="icon-dark" />,
    sepia: <span data-testid="icon-sepia" />,
  },
}));

vi.mock('@/icons/chevron-select.svg', () => ({
  default: () => <span data-testid="chevron" />,
}));

vi.mock('../PopoverMenu/PopoverMenu', () => {
  const PopoverMenuMock = ({
    trigger,
    children,
  }: {
    trigger: React.ReactNode;
    children: React.ReactNode;
  }) => React.createElement('div', null, trigger, React.createElement('div', null, children));
  PopoverMenuMock.Item = ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => React.createElement('button', { type: 'button', role: 'menuitem', onClick }, children);
  return { default: PopoverMenuMock };
});

describe('FooterThemeSwitcher', () => {
  const dispatchMock = vi.fn();
  const onSettingsChangeMock = vi.fn();

  beforeEach(() => {
    dispatchMock.mockReset();
    onSettingsChangeMock.mockReset();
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
    render(
      <TooltipProvider>
        <FooterThemeSwitcher />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole('menuitem', { name: 'themes.light' }));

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
    render(
      <TooltipProvider>
        <FooterThemeSwitcher />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole('menuitem', { name: 'themes.auto' }));

    expect(onSettingsChangeMock).not.toHaveBeenCalled();
    expect(dispatchMock).not.toHaveBeenCalled();
  });

  it('disables the trigger button and marks it busy while persisting', () => {
    vi.mocked(usePersistPreferenceGroup).mockReturnValue({
      actions: {
        onSettingsChange: onSettingsChangeMock,
        onSettingsChangeWithoutDispatch: vi.fn(),
        onXstateSettingsChange: vi.fn(),
      },
      isLoading: true,
    });

    render(
      <TooltipProvider>
        <FooterThemeSwitcher />
      </TooltipProvider>,
    );

    const triggerButton = screen.getByRole('button', { name: /themes\.auto/i });
    expect(triggerButton.hasAttribute('disabled')).toBe(true);
    expect(triggerButton.getAttribute('aria-busy')).toBe('true');
  });
});
