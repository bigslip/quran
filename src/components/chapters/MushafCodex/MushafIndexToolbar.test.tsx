/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import MushafIndexToolbar, { MushafIndexToolbarProps } from './MushafIndexToolbar';
import { CodexLayoutMode, CodexSortOrder, CodexTabView, RevelationFilter } from './types';

import { TestId } from '@/tests/test-ids';

vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('@/icons/caret-down.svg', () => ({ default: () => <svg data-testid="caret-down-icon" /> }));
vi.mock('@/icons/close.svg', () => ({ default: () => <svg data-testid="close-icon" /> }));
vi.mock('@/icons/search.svg', () => ({ default: () => <svg data-testid="search-icon" /> }));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (
      key: string,
      params?: Record<string, string | number> | null,
      options?: { default?: string },
    ) => options?.default || (params ? `${key}:${JSON.stringify(params)}` : key),
    lang: 'en',
  }),
}));

const createProps = (
  overrides: Partial<MushafIndexToolbarProps> = {},
): MushafIndexToolbarProps => ({
  view: CodexTabView.Surah,
  onViewChange: vi.fn(),
  sortOrder: CodexSortOrder.ASC,
  onSortToggle: vi.fn(),
  searchQuery: '',
  onSearchChange: vi.fn(),
  onClearSearch: vi.fn(),
  revelationFilter: RevelationFilter.All,
  onRevelationFilterChange: vi.fn(),
  allCount: 114,
  makkiCount: 86,
  madaniCount: 28,
  layoutMode: CodexLayoutMode.Ledger,
  onLayoutModeChange: vi.fn(),
  ...overrides,
});

describe('MushafIndexToolbar tabs and navigation', () => {
  afterEach(cleanup);

  it('renders tabs with TestId.TABS_CONTAINER, data-selectedtab, and id="juz-tab"', () => {
    render(<MushafIndexToolbar {...createProps()} />);

    const tabsContainer = screen.getByTestId(TestId.TABS_CONTAINER);
    expect(tabsContainer.getAttribute('data-selectedtab')).toBe(CodexTabView.Surah);
    expect(screen.getByRole('tab', { name: 'Surah' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Juz' }).getAttribute('id')).toBe('juz-tab');
    expect(screen.getByRole('tab', { name: 'Revelation Order' })).toBeDefined();
  });

  it('invokes onViewChange when selecting another tab', () => {
    const onViewChange = vi.fn();
    render(<MushafIndexToolbar {...createProps({ onViewChange })} />);

    const juzTab = screen.getByRole('tab', { name: 'Juz' });
    fireEvent.mouseDown(juzTab);
    fireEvent.click(juzTab);

    expect(onViewChange).toHaveBeenCalledWith(CodexTabView.Juz);
  });
});

describe('MushafIndexToolbar search and filter controls', () => {
  afterEach(cleanup);

  it('fires search and clear callbacks and toggles clear button visibility', () => {
    const onSearchChange = vi.fn();
    const onClearSearch = vi.fn();
    const { rerender } = render(
      <MushafIndexToolbar {...createProps({ onSearchChange, onClearSearch })} />,
    );

    const input = screen.getByTestId('surah-search-input');
    expect(input.getAttribute('placeholder')).toBe('Filter surah or number...');
    expect(screen.queryByTestId('clear-surah-search')).toBeNull();

    fireEvent.change(input, { target: { value: 'Kahf' } });
    expect(onSearchChange).toHaveBeenCalledWith('Kahf');

    rerender(
      <MushafIndexToolbar
        {...createProps({ searchQuery: 'Kahf', onSearchChange, onClearSearch })}
      />,
    );
    fireEvent.click(screen.getByTestId('clear-surah-search'));
    expect(onClearSearch).toHaveBeenCalledTimes(1);
  });

  it('renders revelation pills with counts, aria-pressed state, and callbacks', () => {
    const onRevelationFilterChange = vi.fn();
    render(
      <MushafIndexToolbar
        {...createProps({ revelationFilter: RevelationFilter.Makki, onRevelationFilterChange })}
      />,
    );

    expect(screen.getByTestId('filter-pill-all').textContent).toBe('All (114)');
    expect(screen.getByTestId('filter-pill-makki').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('filter-pill-madani').textContent).toBe('Madani (28)');

    fireEvent.click(screen.getByTestId('filter-pill-madani'));
    expect(onRevelationFilterChange).toHaveBeenCalledWith(RevelationFilter.Madani);
  });
});

describe('MushafIndexToolbar sort, layout, and view modes', () => {
  afterEach(cleanup);

  it('renders semantic sort button and layout toggle buttons with callbacks', () => {
    const onSortToggle = vi.fn();
    const onLayoutModeChange = vi.fn();
    render(<MushafIndexToolbar {...createProps({ onSortToggle, onLayoutModeChange })} />);

    const sortButton = screen.getByRole('button', { name: /ascending/i });
    expect(sortButton.tagName).toBe('BUTTON');
    expect(sortButton.getAttribute('type')).toBe('button');
    fireEvent.click(sortButton);
    expect(onSortToggle).toHaveBeenCalledTimes(1);

    expect(screen.getByTestId('codex-view-ledger').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('codex-view-grid').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByTestId('codex-view-grid'));
    expect(onLayoutModeChange).toHaveBeenCalledWith(CodexLayoutMode.Grid);
  });

  it('hides filters on Juz view and shows them on RevelationOrder view', () => {
    const { rerender } = render(
      <MushafIndexToolbar
        {...createProps({ view: CodexTabView.Juz, sortOrder: CodexSortOrder.DESC })}
      />,
    );

    expect(screen.queryByTestId('surah-search-input')).toBeNull();
    expect(screen.queryByTestId('filter-pill-all')).toBeNull();
    expect(screen.queryByTestId('codex-view-ledger')).toBeNull();
    expect(screen.getByRole('button', { name: /descending/i })).toBeDefined();

    rerender(<MushafIndexToolbar {...createProps({ view: CodexTabView.RevelationOrder })} />);
    expect(screen.getByTestId('surah-search-input')).toBeDefined();
    expect(screen.getByTestId('filter-pill-all')).toBeDefined();
    expect(screen.getByTestId('codex-view-ledger')).toBeDefined();
    expect(screen.getByTestId('codex-view-grid')).toBeDefined();
  });
});
