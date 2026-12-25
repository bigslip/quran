/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ChapterHeader from './index';

import DataContext from '@/contexts/DataContext';
import Chapter from 'types/Chapter';

let mockLang = 'en';
let mockDirection = 'ltr';

vi.mock('@/icons/info.svg', () => ({ default: () => <svg data-testid="info-icon" /> }));
vi.mock('/public/icons/info.svg', () => ({ default: () => <svg data-testid="info-icon" /> }));
vi.mock('/public/bismillah.svg', () => ({ default: () => <svg data-testid="bismillah-svg" /> }));
vi.mock('@/icons/bismillah.svg', () => ({ default: () => <svg data-testid="bismillah-svg" /> }));
vi.mock('@/hooks/useDirection', () => ({ default: () => mockDirection }));
vi.mock('react-redux', () => ({ useDispatch: () => vi.fn(), useSelector: () => ({}) }));
vi.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/[chapterId]', asPath: '/2', locale: mockLang }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, params?: Record<string, string | number>, options?: { default?: string }) => {
      if (params?.chapterName) return `Read and listen to Surah ${params.chapterName}`;
      return options?.default ?? key;
    },
    lang: mockLang,
  }),
}));

vi.mock('@/components/QuranReader/PlayChapterAudioButton', () => ({
  default: () => (
    <button type="button" data-testid="listen-button">
      Listen
    </button>
  ),
}));
vi.mock('./components/TranslationSettingsButton', () => ({
  default: () => (
    <button type="button" data-testid="translation-settings-button">
      Translation
    </button>
  ),
}));
vi.mock('./ReadingModeActions', () => ({
  default: () => (
    <button type="button" data-testid="reading-mode-actions">
      Reading Mode
    </button>
  ),
}));

const baseChapter = (overrides: Partial<Chapter>): Chapter => ({
  id: 67,
  transliteratedName: 'Al-Mulk',
  translatedName: 'The Sovereignty',
  versesCount: 30,
  revelationPlace: 'makkah',
  revelationOrder: 77,
  bismillahPre: true,
  nameSimple: 'Al-Mulk',
  nameArabic: 'الملك',
  nameComplex: 'Al-Mulk',
  pages: [562, 564],
  slug: 'al-mulk',
  defaultSlug: 'al-mulk',
  ...overrides,
});

const mockChapters: Record<string, Chapter> = {
  '2': baseChapter({
    id: 2,
    transliteratedName: 'Al-Baqarah',
    translatedName: 'The Cow',
    versesCount: 286,
    revelationPlace: 'madinah',
    nameSimple: 'Al-Baqarah',
    nameArabic: 'البقرة',
    nameComplex: 'Al-Baqarah',
    slug: 'al-baqarah',
    defaultSlug: 'al-baqarah',
  }),
  '67': baseChapter({}),
};

const mockArabicChapters: Record<string, Chapter> = {
  '67': baseChapter({ transliteratedName: 'الملك', translatedName: 'الملك' }),
};

beforeEach(() => {
  mockLang = 'en';
  mockDirection = 'ltr';
});

afterEach(cleanup);

describe('ChapterHeader (Illuminated Tazhib Cartouche)', () => {
  it('renders cartouche banner, title, metadata, seo intro, action strip, and bismillah', () => {
    render(
      <DataContext.Provider value={mockChapters}>
        <ChapterHeader chapterId="67" isTranslationView />
      </DataContext.Provider>,
    );

    expect(screen.getByTestId('chapter-header-card')).toBeTruthy();
    expect(screen.getByTestId('tazhib-surah-cartouche')).toBeTruthy();
    expect(screen.getByTestId('chapter-title')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Surah Al-Mulk/i);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/The Sovereignty/i);
    const metadataText = screen.getByTestId('chapter-metadata').textContent ?? '';
    expect(metadataText).toMatch(/Meccan/i);
    expect(metadataText).toMatch(/30 Ayahs/i);
    expect(metadataText).toMatch(/Juz 29/i);
    expect(screen.getByText(/Read and listen to Surah Al-Mulk/i)).toBeTruthy();
    expect(screen.getByTestId('chapter-header-top-controls')).toBeTruthy();
    expect(screen.getByTestId('listen-button')).toBeTruthy();
    expect(screen.getByTestId('surah-info-button')).toBeTruthy();
    expect(screen.getByTestId('translation-settings-button')).toBeTruthy();
    expect(screen.getByTestId('bismillah-section')).toBeTruthy();
  });

  it('formats multi-Juz chapters cleanly in metadata', () => {
    render(
      <DataContext.Provider value={mockChapters}>
        <ChapterHeader chapterId="2" isTranslationView />
      </DataContext.Provider>,
    );

    const metadataText = screen.getByTestId('chapter-metadata').textContent ?? '';
    expect(metadataText).toMatch(/Medinan/i);
    expect(metadataText).toMatch(/286 Ayahs/i);
    expect(metadataText).toMatch(/Juz 1–3/i);
  });

  it('sets dir="rtl" and avoids repeating Arabic Surah name into h2 when lang is Arabic', () => {
    mockLang = 'ar';
    mockDirection = 'rtl';

    const { container } = render(
      <DataContext.Provider value={mockArabicChapters}>
        <ChapterHeader chapterId="67" isTranslationView />
      </DataContext.Provider>,
    );

    expect(container.firstElementChild?.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('الملك');
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    const calligraphyEl = container.querySelector('[lang="ar"][translate="no"]');
    expect(calligraphyEl?.getAttribute('dir')).toBe('rtl');
    expect(calligraphyEl?.getAttribute('aria-hidden')).toBe('true');
  });
});
