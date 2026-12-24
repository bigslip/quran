/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CodexLayoutMode } from './MushafCodex';
import RevelationOrderView from './RevelationOrderView';

import { TestId, getSurahCodexItemTestId } from '@/tests/test-ids';
import Chapter from 'types/Chapter';

const mockPush = vi.fn();
const mockDispatch = vi.fn();
const mockOnSettingsChange = vi.fn((key, val, successAction, undoAction, group, cb) => {
  if (cb) cb();
});

vi.mock('next/router', () => ({ useRouter: () => ({ push: mockPush, locale: 'en' }) }));
vi.mock('react-redux', () => ({ useDispatch: () => mockDispatch, useSelector: vi.fn() }));
vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: () => ({ actions: { onSettingsChange: mockOnSettingsChange }, isLoading: false }),
}));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (
      key: string,
      query?: Record<string, string | number> | null,
      options?: { default?: string },
    ) => options?.default ?? (query ? `${key}:${JSON.stringify(query)}` : key),
    lang: 'en',
  }),
}));
vi.mock('@/utils/eventLogger', () => ({ logButtonClick: vi.fn(), logValueChange: vi.fn() }));

const makeChapter = (
  id: number,
  transliteratedName: string,
  translatedName: string,
  revelationPlace: 'makkah' | 'madinah',
  versesCount: number,
  revelationOrder: number,
  defaultSlug: string,
): Chapter => ({
  id,
  revelationOrder,
  revelationPlace,
  nameComplex: transliteratedName,
  nameSimple: transliteratedName,
  transliteratedName,
  nameArabic: transliteratedName,
  versesCount,
  translatedName,
  pages: [1, 1],
  bismillahPre: id !== 1,
  defaultSlug,
});

const mockChapters: Chapter[] = [
  makeChapter(1, 'Al-Fatihah', 'The Opener', 'makkah', 7, 5, 'al-fatihah'),
  makeChapter(68, 'Al-Qalam', 'The Pen', 'makkah', 52, 2, 'al-qalam'),
  makeChapter(96, "Al-'Alaq", 'The Clot', 'makkah', 19, 1, 'al-alaq'),
  makeChapter(110, 'An-Nasr', 'The Divine Support', 'madinah', 3, 114, 'an-nasr'),
];

describe('RevelationOrderView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('renders chapters ordered by chronological revelation order (96, 68, 1, 110)', () => {
    render(<RevelationOrderView isDescending={false} chapters={mockChapters} />);

    const spread = screen.getByTestId(TestId.MUSHAF_CODEX_SPREAD);
    expect(spread.getAttribute('data-layout')).toBe(CodexLayoutMode.Ledger);
    expect(screen.queryByTestId('juz-jump-1')).toBeNull();

    const items = screen.getAllByTestId(/surah-codex-item-\d+/);
    expect(items).toHaveLength(4);
    expect(items[0].getAttribute('data-testid')).toBe(getSurahCodexItemTestId(96));
    expect(items[0].textContent).toContain("Al-'Alaq");
    expect(items[0].textContent).toContain('1');
    expect(items[1].getAttribute('data-testid')).toBe(getSurahCodexItemTestId(68));
    expect(items[1].textContent).toContain('2');
    expect(items[2].getAttribute('data-testid')).toBe(getSurahCodexItemTestId(1));
    expect(items[2].textContent).toContain('5');
    expect(items[3].getAttribute('data-testid')).toBe(getSurahCodexItemTestId(110));
    expect(items[3].textContent).toContain('114');
  });

  it('renders descending revelation order when isDescending is true (110, 1, 68, 96)', () => {
    render(<RevelationOrderView isDescending chapters={mockChapters} />);

    const items = screen.getAllByTestId(/surah-codex-item-\d+/);
    expect(items.map((el) => el.getAttribute('data-testid'))).toEqual([
      getSurahCodexItemTestId(110),
      getSurahCodexItemTestId(1),
      getSurahCodexItemTestId(68),
      getSurahCodexItemTestId(96),
    ]);
    expect(items[0].textContent).toContain('114');
    expect(items[3].textContent).toContain('1');
  });

  it('forwards layoutMode to MushafCodexSpread', () => {
    render(
      <RevelationOrderView
        isDescending={false}
        chapters={mockChapters}
        layoutMode={CodexLayoutMode.Grid}
      />,
    );

    expect(screen.getByTestId(TestId.MUSHAF_CODEX_SPREAD).getAttribute('data-layout')).toBe(
      CodexLayoutMode.Grid,
    );
  });

  it('sets reading by revelation order in redux and navigates to the surah on click', () => {
    render(<RevelationOrderView isDescending={false} chapters={mockChapters} />);

    fireEvent.click(screen.getByTestId(getSurahCodexItemTestId(96)));

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'revelationOrder/setIsReadingByRevelationOrder',
      payload: true,
    });
    expect(mockPush).toHaveBeenCalledWith('/96');
  });
});
