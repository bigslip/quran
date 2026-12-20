import React from 'react';

import { act, cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSelector } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useThemeDetector from './useThemeDetector';

import ThemeType from '@/redux/types/ThemeType';

vi.mock('react-redux', () => ({
  shallowEqual: vi.fn(),
  useSelector: vi.fn(),
}));

const mockUseSelector = vi.mocked(useSelector);

const Probe = () => {
  const { isDarkTheme, themeVariant } = useThemeDetector();
  return (
    <div data-testid="probe" data-dark={String(isDarkTheme)} data-variant={themeVariant}>
      {themeVariant}
    </div>
  );
};

describe('useThemeDetector', () => {
  let listeners: Array<(e: MediaQueryListEvent) => void>;
  let matchesDark: boolean;

  beforeEach(() => {
    listeners = [];
    matchesDark = false;
    mockUseSelector.mockReturnValue({ type: ThemeType.Auto });

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('dark') ? matchesDark : !matchesDark,
        media: query,
        addEventListener: (...args: [string, (e: MediaQueryListEvent) => void]) => {
          listeners.push(args[1]);
        },
        removeEventListener: (...args: [string, (e: MediaQueryListEvent) => void]) => {
          listeners = listeners.filter((item) => item !== args[1]);
        },
      })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders light during SSR even when OS is dark to avoid hydration mismatches, then syncs in useEffect', () => {
    matchesDark = true;

    const ssrMarkup = renderToStaticMarkup(<Probe />);
    expect(ssrMarkup).toContain('data-dark="false"');
    expect(ssrMarkup).toContain('data-variant="light"');

    render(<Probe />);
    expect(screen.getByTestId('probe').getAttribute('data-dark')).toBe('true');
    expect(screen.getByTestId('probe').getAttribute('data-variant')).toBe(ThemeType.Dark);
  });

  it('updates themeVariant when OS preference changes under auto theme', () => {
    matchesDark = false;
    render(<Probe />);
    expect(screen.getByTestId('probe').getAttribute('data-variant')).toBe(ThemeType.Light);

    act(() => {
      listeners.forEach((cb) => cb({ matches: true } as MediaQueryListEvent));
    });
    expect(screen.getByTestId('probe').getAttribute('data-variant')).toBe(ThemeType.Dark);
  });

  it('always respects explicit light theme even when OS prefers dark', () => {
    matchesDark = true;
    mockUseSelector.mockReturnValue({ type: ThemeType.Light });

    render(<Probe />);
    expect(screen.getByTestId('probe').getAttribute('data-variant')).toBe(ThemeType.Light);
  });
});
