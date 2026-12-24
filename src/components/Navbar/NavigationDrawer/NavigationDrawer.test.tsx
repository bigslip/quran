import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import NavigationDrawer from './NavigationDrawer';

import {
  navbarSlice,
  setIsNavigationDrawerOpen,
  SettingsTab,
  SettingsView,
} from '@/redux/slices/navbar';

const { dynamicOptionsSpy } = vi.hoisted(() => ({
  dynamicOptionsSpy: vi.fn(),
}));

vi.mock('next/dynamic', () => ({
  default: (...args: unknown[]) => {
    dynamicOptionsSpy(args[1]);
    const MockSterlingGateNav = ({ isOpen }: { isOpen: boolean }) => (
      <div data-testid="mock-sterling-gate-nav" data-open={String(isOpen)} />
    );
    return MockSterlingGateNav;
  },
}));

const createTestStore = (initialOpen = false) =>
  configureStore({
    reducer: {
      navbar: navbarSlice.reducer,
    },
    preloadedState: {
      navbar: {
        isVisible: true,
        isNavigationDrawerOpen: initialOpen,
        isSearchDrawerOpen: false,
        isSettingsDrawerOpen: false,
        isLanguageDrawerOpen: false,
        settingsView: SettingsView.Body,
        lastSettingsView: SettingsView.Body,
        lastSettingsTab: SettingsTab.Arabic,
        disableSearchDrawerTransition: false,
        lockVisibilityState: false,
      },
    },
  });

describe('NavigationDrawer', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not configure an in-flow loading fallback on the dynamic drawer import', () => {
    expect(dynamicOptionsSpy).toHaveBeenCalledWith({ ssr: false });
  });

  it('renders nothing before the navigation drawer has been opened', () => {
    const store = createTestStore(false);
    const { container } = render(
      <Provider store={store}>
        <NavigationDrawer />
      </Provider>,
    );

    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId('mock-sterling-gate-nav')).toBeNull();
  });

  it('mounts SterlingGateNav on open and keeps it mounted on close for exit transitions', () => {
    const store = createTestStore(false);
    render(
      <Provider store={store}>
        <NavigationDrawer />
      </Provider>,
    );

    act(() => {
      store.dispatch(setIsNavigationDrawerOpen(true));
    });

    const nav = screen.getByTestId('mock-sterling-gate-nav');
    expect(nav.getAttribute('data-open')).toBe('true');

    act(() => {
      store.dispatch(setIsNavigationDrawerOpen(false));
    });

    expect(screen.getByTestId('mock-sterling-gate-nav').getAttribute('data-open')).toBe('false');
  });
});
