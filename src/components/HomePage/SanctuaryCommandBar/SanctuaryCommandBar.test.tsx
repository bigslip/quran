/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import SanctuaryCommandBar from './SanctuaryCommandBar';

import { navbarSlice } from '@/redux/slices/navbar';
import { logButtonClick } from '@/utils/eventLogger';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (
      key: string,
      query?: Record<string, string | number> | null,
      options?: { default?: string },
    ) => options?.default || (query ? key : key),
    lang: 'en',
  }),
}));

vi.mock('@/icons/search.svg', () => ({
  default: () => <svg data-testid="icon-search" />,
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
}));

const createTestStore = () =>
  configureStore({
    reducer: {
      navbar: navbarSlice.reducer,
    },
  });

describe('SanctuaryCommandBar Component', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders command launcher with search icon, placeholder text, and shortcut key', () => {
    render(
      <Provider store={store}>
        <SanctuaryCommandBar />
      </Provider>,
    );

    const button = screen.getByTestId('sanctuary-command-bar');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Search Quran');
    expect(screen.getByTestId('icon-search')).toBeTruthy();
    expect(screen.getByText('Search verses, surahs, topics, or jump to ayah...')).toBeTruthy();
    expect(screen.getByTestId('command-bar-shortcut').textContent).toMatch(/⌘K|Ctrl\+K/);
  });

  it('dispatches open search drawer action and logs analytics event when clicked', () => {
    render(
      <Provider store={store}>
        <SanctuaryCommandBar />
      </Provider>,
    );

    expect(store.getState().navbar.isSearchDrawerOpen).toBe(false);

    const button = screen.getByTestId('sanctuary-command-bar');
    fireEvent.click(button);

    expect(store.getState().navbar.isSearchDrawerOpen).toBe(true);
    expect(logButtonClick).toHaveBeenCalledWith('homepage_hero_command_bar');
  });
});
