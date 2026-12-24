/* eslint-disable react/no-multi-comp */
import React from 'react';

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FooterLanguageSelector from './FooterLanguageSelector';

import { ToastStatus, useToast } from '@/dls/Toast/Toast';
import useLanguageChange from '@/hooks/useLanguageChange';
import { logEvent } from '@/utils/eventLogger';
import { getLocaleName } from '@/utils/locale';
import i18nConfig from 'i18n.json';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));
vi.mock('@/dls/Toast/Toast', () => ({
  ToastStatus: {
    Success: 'success',
    Error: 'error',
    Warning: 'warning',
  },
  useToast: vi.fn(),
}));
vi.mock('@/hooks/useLanguageChange', () => ({ default: vi.fn() }));
vi.mock('@/utils/eventLogger', () => ({ logEvent: vi.fn() }));
vi.mock('@/icons/globe.svg', () => ({ default: () => <span data-testid="globe" /> }));
vi.mock('@/icons/chevron-down.svg', () => ({ default: () => <span data-testid="chevron" /> }));
vi.mock('@/icons/check.svg', () => ({ default: () => <span data-testid="check" /> }));

interface MockPopoverProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  isPortalled?: boolean;
  expandDirection?: string;
  onOpenChange?: (open: boolean) => void;
}

let capturedPopoverProps: MockPopoverProps | undefined;

vi.mock('../PopoverMenu/PopoverMenu', () => {
  const PopoverMenuMock = ({
    trigger,
    children,
    isPortalled,
    expandDirection,
    onOpenChange,
  }: MockPopoverProps) => {
    capturedPopoverProps = { trigger, children, isPortalled, expandDirection, onOpenChange };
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

describe('FooterLanguageSelector', () => {
  const onLanguageChangeMock = vi.fn();
  const toastMock = vi.fn();

  beforeEach(() => {
    capturedPopoverProps = undefined;
    onLanguageChangeMock.mockReset();
    onLanguageChangeMock.mockResolvedValue(undefined);
    toastMock.mockReset();
    vi.mocked(useToast).mockReturnValue(toastMock);
    vi.mocked(logEvent).mockReset();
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

  it('renders current locale name, micro-label, and non-portalled top popover', () => {
    // Arrange & Act
    render(<FooterLanguageSelector />);

    // Assert
    const triggerButton = screen.getByRole('button', { name: /language.*English/i });
    expect(triggerButton).toBeTruthy();
    expect(capturedPopoverProps?.isPortalled).toBe(false);
    expect(capturedPopoverProps?.expandDirection).toBe('top');
  });

  it('lists all locales from i18n.json as menuitem elements', () => {
    // Arrange & Act
    render(<FooterLanguageSelector />);

    // Assert
    i18nConfig.locales.forEach((locale) => {
      const expectedName = getLocaleName(locale);
      expect(screen.getByRole('menuitem', { name: expectedName })).toBeTruthy();
    });
  });

  it('calls onLanguageChange when selecting a new language', () => {
    // Arrange
    render(<FooterLanguageSelector />);

    // Act
    fireEvent.click(screen.getByRole('menuitem', { name: getLocaleName('fa') }));

    // Assert
    expect(onLanguageChangeMock).toHaveBeenCalledWith('fa');
  });

  it('shows an error toast when changing language fails', async () => {
    // Arrange
    onLanguageChangeMock.mockRejectedValueOnce(new Error('Network error'));
    render(<FooterLanguageSelector />);

    // Act
    fireEvent.click(screen.getByRole('menuitem', { name: getLocaleName('ar') }));

    // Assert
    await waitFor(() => {
      expect(toastMock).toHaveBeenCalledWith('error.general', {
        status: ToastStatus.Error,
      });
    });
  });

  it('disables the trigger button and sets aria-busy while changing language', () => {
    // Arrange
    vi.mocked(useLanguageChange).mockReturnValue({
      isChangingLanguage: true,
      changingLocale: 'ar',
      onLanguageChange: onLanguageChangeMock,
    });

    // Act
    render(<FooterLanguageSelector />);

    // Assert
    const triggerButton = screen.getByRole('button', { name: /English/i });
    expect(triggerButton.hasAttribute('disabled')).toBe(true);
    expect(triggerButton.getAttribute('aria-busy')).toBe('true');
  });

  it('logs open and close events when popover state changes', () => {
    // Arrange
    render(<FooterLanguageSelector />);

    // Act
    capturedPopoverProps?.onOpenChange?.(true);
    capturedPopoverProps?.onOpenChange?.(false);

    // Assert
    expect(logEvent).toHaveBeenNthCalledWith(1, 'footer_language_selector_open');
    expect(logEvent).toHaveBeenNthCalledWith(2, 'footer_language_selector_close');
  });
});
