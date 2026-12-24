/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ChapterAndJuzList from './ChapterAndJuzList';
import { CODEX_LAYOUT_STORAGE_KEY, CodexLayoutMode } from './MushafCodex';

import { TestId, getSurahCodexItemTestId } from '@/tests/test-ids';
import Chapter from 'types/Chapter';

vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('@/icons/caret-down.svg', () => ({ default: () => <svg data-testid="caret-down-icon" /> }));
vi.mock('@/icons/close.svg', () => ({ default: () => <svg data-testid="close-icon" /> }));
vi.mock('@/icons/search.svg', () => ({ default: () => <svg data-testid="search-icon" /> }));
vi.mock('next-translate/Trans', () => ({
  default: ({ i18nKey }: { i18nKey: string }) => <span data-testid="trans-text">{i18nKey}</span>,
}));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (k: string, q?: Record<string, string | number> | null, o?: { default?: string }) =>
      o?.default ?? (q ? `${k}:${JSON.stringify(q)}` : k),
    lang: 'en',
  }),
}));
vi.mock('next/dynamic', () => ({
  default: () =>
    function DynamicMock({ layoutMode }: { layoutMode?: string }) {
      return <div data-testid="dynamic-component" data-layout={layoutMode ?? ''} />;
    },
}));

const makeChapter = (
  id: number,
  name: string,
  translated: string,
  place: 'makkah' | 'madinah',
  versesCount: number,
  revelationOrder: number,
  nameComplex = name,
): Chapter => ({
  id,
  revelationOrder,
  revelationPlace: place,
  nameComplex,
  nameSimple: name,
  transliteratedName: name,
  nameArabic: name,
  versesCount,
  translatedName: translated,
  pages: [1, 1],
  bismillahPre: id !== 1,
  defaultSlug: name.toLowerCase(),
});

const mockChapters: Chapter[] = [
  makeChapter(1, 'Al-Fatihah', 'The Opener', 'makkah', 7, 5, 'Al-Fātihah'),
  makeChapter(2, 'Al-Baqarah', 'The Cow', 'madinah', 286, 87),
  makeChapter(18, 'Al-Kahf', 'The Cave', 'makkah', 110, 69),
];

describe('ChapterAndJuzList', () => {
  let store: Record<string, string> = {};
  beforeEach(() => {
    store = {};
    const mockStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
    };
    Object.defineProperty(window, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
  });
  afterEach(cleanup);

  it('renders codex spread, search, filter counts, and filters by name/number/diacritics', () => {
    render(<ChapterAndJuzList chapters={mockChapters} />);
    expect(screen.getByTestId(TestId.CHAPTER_AND_JUZ_LIST)).toBeDefined();
    expect(screen.getByTestId(TestId.MUSHAF_CODEX_SPREAD)).toBeDefined();
    expect(screen.getByTestId('filter-pill-all').textContent).toBe('All (3)');
    expect(screen.getByTestId('filter-pill-makki').textContent).toBe('Makki (2)');
    expect(screen.getByTestId('filter-pill-madani').textContent).toBe('Madani (1)');

    const input = screen.getByTestId('surah-search-input') as HTMLInputElement;
    expect(input.getAttribute('placeholder')).toBe('Filter surah or number...');
    fireEvent.change(input, { target: { value: 'Kahf' } });
    expect(screen.getByTestId(getSurahCodexItemTestId(18))).toBeDefined();
    expect(screen.queryByTestId(getSurahCodexItemTestId(1))).toBeNull();
    fireEvent.change(input, { target: { value: '18' } });
    expect(screen.getByTestId(getSurahCodexItemTestId(18))).toBeDefined();
    fireEvent.change(input, { target: { value: 'The Cow' } });
    expect(screen.getByTestId(getSurahCodexItemTestId(2))).toBeDefined();
    fireEvent.change(input, { target: { value: 'fatihah' } });
    expect(screen.getByTestId(getSurahCodexItemTestId(1))).toBeDefined();

    fireEvent.click(screen.getByTestId('clear-surah-search'));
    expect(input.value).toBe('');
    expect(screen.getAllByTestId(/surah-codex-item-\d+/)).toHaveLength(3);
  });

  it('filters Makki/Madani, handles empty-state reset, and toggles sort order', () => {
    render(<ChapterAndJuzList chapters={mockChapters} />);
    fireEvent.click(screen.getByTestId('filter-pill-makki'));
    expect(screen.getByTestId('filter-pill-makki').getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByTestId(getSurahCodexItemTestId(2))).toBeNull();

    fireEvent.click(screen.getByTestId('filter-pill-madani'));
    expect(screen.getByTestId(getSurahCodexItemTestId(2))).toBeDefined();
    expect(screen.queryByTestId(getSurahCodexItemTestId(1))).toBeNull();

    const input = screen.getByTestId('surah-search-input');
    fireEvent.change(input, { target: { value: 'xyznonexistent' } });
    expect(screen.getByTestId('no-surahs-found')).toBeDefined();
    fireEvent.click(screen.getByTestId('reset-surah-filters'));
    expect(screen.getAllByTestId(/surah-codex-item-\d+/)).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: /ascending/i }));
    const ids = screen.getAllByTestId(/surah-codex-item-\d+/).map((e) => e.dataset.testid);
    expect(ids).toEqual([18, 2, 1].map(getSurahCodexItemTestId));
  });

  it('toggles Ledger/Grid layout, persists to localStorage, and hydrates on mount', () => {
    render(<ChapterAndJuzList chapters={mockChapters} />);
    const getLayout = () => screen.getByTestId(TestId.MUSHAF_CODEX_SPREAD).dataset.layout;
    expect(getLayout()).toBe(CodexLayoutMode.Ledger);

    fireEvent.click(screen.getByTestId(TestId.CODEX_VIEW_GRID));
    expect(getLayout()).toBe(CodexLayoutMode.Grid);
    expect(window.localStorage.getItem(CODEX_LAYOUT_STORAGE_KEY)).toBe(CodexLayoutMode.Grid);

    cleanup();
    render(<ChapterAndJuzList chapters={mockChapters} />);
    expect(getLayout()).toBe(CodexLayoutMode.Grid);
    fireEvent.click(screen.getByTestId(TestId.CODEX_VIEW_LEDGER));
    expect(window.localStorage.getItem(CODEX_LAYOUT_STORAGE_KEY)).toBe(CodexLayoutMode.Ledger);
  });

  it('shows JuzJumpStrip in default Surah view and hides on search, filter, or DESC sort', () => {
    render(<ChapterAndJuzList chapters={mockChapters} />);
    expect(screen.getByTestId('juz-jump-1')).toBeDefined();
    fireEvent.change(screen.getByTestId('surah-search-input'), { target: { value: 'Kahf' } });
    expect(screen.queryByTestId('juz-jump-1')).toBeNull();
    fireEvent.click(screen.getByTestId('clear-surah-search'));
    fireEvent.click(screen.getByTestId('filter-pill-makki'));
    expect(screen.queryByTestId('juz-jump-1')).toBeNull();
    fireEvent.click(screen.getByTestId('filter-pill-all'));
    fireEvent.click(screen.getByRole('button', { name: /ascending/i }));
    expect(screen.queryByTestId('juz-jump-1')).toBeNull();
  });

  it('switches between Surah, Juz (#juz-tab), and Revelation Order tabs', () => {
    render(<ChapterAndJuzList chapters={mockChapters} />);
    const juzTab = screen.getByRole('tab', { name: /juz/i });
    expect(juzTab.getAttribute('id')).toBe('juz-tab');
    fireEvent.mouseDown(juzTab);
    fireEvent.click(juzTab);
    expect(screen.queryByTestId('surah-search-input')).toBeNull();

    const revTab = screen.getByRole('tab', { name: /revelation order/i });
    fireEvent.mouseDown(revTab);
    fireEvent.click(revTab);
    expect(screen.getByTestId('surah-search-input')).toBeDefined();
    expect(screen.getByTestId('trans-text').textContent).toBe('home:revelation-order-disclaimer');
    expect(screen.getByTestId('dynamic-component').dataset.layout).toBe(CodexLayoutMode.Ledger);
  });
});
