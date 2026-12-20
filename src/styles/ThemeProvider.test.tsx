import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSelector } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ThemeProvider from './ThemeProvider';

import ThemeType from '@/redux/types/ThemeType';

vi.mock('react-redux', () => ({
  shallowEqual: vi.fn(),
  useSelector: vi.fn(),
}));

const mockUseSelector = vi.mocked(useSelector);

const resetThemeAttributes = () => {
  document.documentElement.removeAttribute('data-theme');
  document.body.removeAttribute('data-theme');
};

const mockStoreState = (themeType: ThemeType, rehydrated = true) => {
  const persistKey = '_persist';
  mockUseSelector.mockImplementation((selector) =>
    selector({
      theme: { type: themeType },
      [persistKey]: { rehydrated },
    } as never),
  );
};

beforeEach(resetThemeAttributes);
afterEach(() => {
  cleanup();
  resetThemeAttributes();
  vi.restoreAllMocks();
});

describe('ThemeProvider attribute sync', () => {
  it.each([ThemeType.Auto, ThemeType.Light, ThemeType.Dark, ThemeType.Sepia])(
    'sets data-theme=%s on documentElement and body',
    (themeType) => {
      mockStoreState(themeType);

      render(
        <ThemeProvider>
          <span data-testid="theme-child" />
        </ThemeProvider>,
      );

      expect(document.documentElement.getAttribute('data-theme')).toBe(themeType);
      expect(document.body.getAttribute('data-theme')).toBe(themeType);
      expect(screen.getByTestId('theme-child')).toBeTruthy();
    },
  );
});

describe('ThemeProvider updates and lifecycle', () => {
  it('updates both html and body when theme.type changes', () => {
    mockStoreState(ThemeType.Auto);
    const { rerender } = render(
      <ThemeProvider>
        <div data-testid="dynamic-child" />
      </ThemeProvider>,
    );

    [ThemeType.Light, ThemeType.Dark, ThemeType.Sepia].forEach((nextTheme) => {
      mockStoreState(nextTheme);
      rerender(
        <ThemeProvider>
          <div data-testid="dynamic-child" />
        </ThemeProvider>,
      );

      expect(document.documentElement.getAttribute('data-theme')).toBe(nextTheme);
      expect(document.body.getAttribute('data-theme')).toBe(nextTheme);
    });
  });

  it('preserves pre-bootstrapped data-theme until redux-persist finishes rehydrating', () => {
    document.documentElement.setAttribute('data-theme', ThemeType.Light);
    document.body.setAttribute('data-theme', ThemeType.Light);

    mockStoreState(ThemeType.Auto, false);

    const { rerender } = render(
      <ThemeProvider>
        <div data-testid="rehydrate-child" />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe(ThemeType.Light);
    expect(document.body.getAttribute('data-theme')).toBe(ThemeType.Light);

    mockStoreState(ThemeType.Sepia, true);
    rerender(
      <ThemeProvider>
        <div data-testid="rehydrate-child" />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe(ThemeType.Sepia);
    expect(document.body.getAttribute('data-theme')).toBe(ThemeType.Sepia);
  });

  it('mutates DOM inside useEffect rather than during render', () => {
    mockStoreState(ThemeType.Dark);
    const htmlSpy = vi.spyOn(document.documentElement, 'setAttribute');
    const bodySpy = vi.spyOn(document.body, 'setAttribute');

    renderToStaticMarkup(
      <ThemeProvider>
        <span data-testid="ssr-child" />
      </ThemeProvider>,
    );

    expect(htmlSpy).not.toHaveBeenCalled();
    expect(bodySpy).not.toHaveBeenCalled();
  });
});
