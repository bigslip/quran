/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MushafCodexSpread from './MushafCodexSpread';
import { CodexLayoutMode } from './types';

import { logButtonClick } from '@/utils/eventLogger';
import Chapter from 'types/Chapter';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, query?: Record<string, unknown> | null, options?: { default?: string }) =>
      options?.default ?? (query ? `${key}:${JSON.stringify(query)}` : key),
    lang: 'en',
  }),
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
}));

const makeChapter = (
  id: number,
  transliteratedName: string,
  translatedName: string,
  revelationPlace: 'makkah' | 'madinah',
  versesCount: number,
  revelationOrder: number,
  slug?: string,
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
  defaultSlug: slug ?? String(id),
  ...(slug ? { slug } : {}),
});

const MOCK_CHAPTERS: Chapter[] = [
  makeChapter(1, 'Al-Fatihah', 'The Opener', 'makkah', 7, 5, 'al-fatihah'),
  makeChapter(2, 'Al-Baqarah', 'The Cow', 'madinah', 286, 87),
  makeChapter(11, 'Hud', 'Hud', 'makkah', 123, 52),
  makeChapter(78, 'An-Naba', 'The Tidings', 'makkah', 40, 80),
];

describe('MushafCodexSpread', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(cleanup);

  it('renders Ledger mode inside ManuscriptFrame with metadata and hidden calligraphy', () => {
    const { container } = render(<MushafCodexSpread chapters={MOCK_CHAPTERS} />);

    const spread = screen.getByTestId('mushaf-codex-spread');
    expect(spread.getAttribute('data-layout')).toBe(CodexLayoutMode.Ledger);
    expect(container.querySelectorAll('svg[viewBox="0 0 18 18"]')).toHaveLength(4);

    const item1 = screen.getByTestId('surah-codex-item-1');
    expect(item1.getAttribute('id')).toBe('surah-codex-1');
    expect(item1.getAttribute('href')).toBe('/al-fatihah');
    expect(item1.textContent).toContain('Al-Fatihah');
    expect(item1.textContent).toContain('The Opener');
    expect(item1.textContent).toContain('Makki · 7 Ayahs');

    expect(screen.getByTestId('surah-codex-item-2').textContent).toContain('Madani · 286 Ayahs');
    expect(screen.getByTestId('surah-codex-item-11').textContent).not.toContain('—');
    expect(item1.querySelector('[translate="no"][aria-hidden="true"]')?.textContent).toBe('001');
  });

  it('renders Grid mode folio cards with summary header and optional Juz jump buttons', () => {
    const { container, rerender } = render(
      <MushafCodexSpread chapters={MOCK_CHAPTERS} layoutMode={CodexLayoutMode.Grid} />,
    );

    expect(screen.getByTestId('mushaf-codex-spread').getAttribute('data-layout')).toBe('grid');
    expect(container.querySelectorAll('svg[viewBox="0 0 18 18"]')).toHaveLength(0);
    expect(screen.getByTestId('juz-jump-strip').textContent).toContain('4 Surahs');
    expect(screen.queryByTestId('juz-jump-30')).toBeNull();
    expect(screen.getByTestId('surah-codex-item-1').textContent).toContain('The Opener');

    rerender(
      <MushafCodexSpread chapters={MOCK_CHAPTERS} layoutMode={CodexLayoutMode.Grid} showJuzJump />,
    );
    expect(screen.getByTestId('juz-jump-30')).toBeDefined();
  });

  it('shows Juz jump controls only when showJuzJump is true and scrolls to target anchor', () => {
    const { rerender } = render(<MushafCodexSpread chapters={MOCK_CHAPTERS} showJuzJump={false} />);

    expect(screen.getByTestId('juz-jump-strip').textContent).toContain('4 Surahs');
    expect(screen.queryByTestId('juz-jump-30')).toBeNull();

    rerender(<MushafCodexSpread chapters={MOCK_CHAPTERS} showJuzJump />);
    expect(screen.getByTestId('juz-jump-strip').textContent).toContain('Surahs 1 – 78');

    const scrollIntoViewMock = vi.fn();
    const focusMock = vi.fn();
    const targetItem = screen.getByTestId('surah-codex-item-78');
    targetItem.scrollIntoView = scrollIntoViewMock;
    targetItem.focus = focusMock;

    fireEvent.click(screen.getByTestId('juz-jump-30'));
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(focusMock).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('supports custom getOrderNumber, intercepts plain clicks, and allows modified clicks', () => {
    const onChapterClick = vi.fn();
    const getOrderNumber = (chapter: Chapter): number => chapter.revelationOrder;

    render(
      <MushafCodexSpread
        chapters={MOCK_CHAPTERS}
        getOrderNumber={getOrderNumber}
        onChapterClick={onChapterClick}
      />,
    );

    const item1 = screen.getByTestId('surah-codex-item-1');
    expect(item1.textContent).toContain('5');

    const modifiedClick = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      metaKey: true,
    });
    fireEvent(item1, modifiedClick);
    expect(modifiedClick.defaultPrevented).toBe(false);
    expect(onChapterClick).not.toHaveBeenCalled();

    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(item1, clickEvent);

    expect(clickEvent.defaultPrevented).toBe(true);
    expect(onChapterClick).toHaveBeenCalledWith(1);
    expect(logButtonClick).not.toHaveBeenCalled();
  });

  it('logs homepage surah card clicks when onChapterClick is not provided', () => {
    render(
      <div onClick={(e) => e.preventDefault()} role="presentation">
        <MushafCodexSpread chapters={MOCK_CHAPTERS} />
      </div>,
    );

    fireEvent.click(screen.getByTestId('surah-codex-item-2'));
    expect(logButtonClick).toHaveBeenCalledWith('homepage_surah_card_2');
  });
});
