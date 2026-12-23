/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LivingAyahCard from './LivingAyahCard';
import { FALLBACK_AYAH_ARABIC } from './useLivingAyah';

import useVerseAndTranslation from '@/hooks/useVerseAndTranslation';
import getCurrentDayAyah from '@/utils/quranInYearCalendar';
import DataContext from 'src/contexts/DataContext';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import ChaptersData from 'types/ChaptersData';
import { CharType } from 'types/Word';

const mockUseTranslation = vi.fn();

vi.mock('next-translate/useTranslation', () => ({ default: () => mockUseTranslation() }));
vi.mock('@/hooks/useVerseAndTranslation', () => ({ default: vi.fn() }));
vi.mock('@/utils/quranInYearCalendar', () => ({ default: vi.fn() }));
vi.mock('@/icons/play-arrow.svg', () => ({ default: () => <svg data-testid="play-icon" /> }));
vi.mock('@/icons/pause.svg', () => ({ default: () => <svg data-testid="pause-icon" /> }));
vi.mock('@/utils/eventLogger', () => ({ logButtonClick: vi.fn() }));

const mockVerseState = (data: unknown, error?: Error) =>
  vi.mocked(useVerseAndTranslation).mockReturnValue({
    data: data as any,
    error,
    mutate: vi.fn(),
    translations: [860],
    translationFontScale: 3,
    quranTextFontScale: 3,
    quranFont: undefined,
  });

const idleSnapshot = {
  context: { surah: 1, ayahNumber: 1 },
  matches: () => false,
  hasTag: () => false,
};

const idleAudioService = {
  send: vi.fn(),
  state: idleSnapshot,
  getSnapshot: () => idleSnapshot,
  subscribe: () => ({ unsubscribe: vi.fn() }),
};

const CHAPTERS = {
  '2': { id: 2, transliteratedName: 'Al-Baqarah', slug: 'al-baqarah', versesCount: 286 },
  '94': { id: 94, transliteratedName: 'Ash-Sharh', slug: 'ash-sharh', versesCount: 8 },
} as unknown as ChaptersData;

const renderCard = () =>
  render(
    <DataContext.Provider value={CHAPTERS}>
      <AudioPlayerMachineContext.Provider value={idleAudioService as any}>
        <LivingAyahCard />
      </AudioPlayerMachineContext.Provider>
    </DataContext.Provider>,
  );

describe('LivingAyahCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseTranslation.mockReturnValue({
      lang: 'en',
      t: (key: string, params?: Record<string, string>) =>
        params ? `${key}:${Object.values(params).join('|')}` : key,
    });
    vi.mocked(getCurrentDayAyah).mockReturnValue({ chapter: 2, verse: 186 });
  });

  afterEach(cleanup);

  it('renders a CLS-safe loading skeleton while verse data is loading', () => {
    mockVerseState(undefined);
    renderCard();
    expect(screen.getByTestId('living-ayah-skeleton').getAttribute('role')).toBe('status');
    expect(screen.queryByTestId('living-ayah-card')).toBeNull();
  });

  it('renders live verse with RTL Arabic script, stripped translation, and Read in Surah link', () => {
    mockVerseState({
      verses: [
        {
          id: 193,
          verseNumber: 186,
          chapterId: 2,
          verseKey: '2:186',
          words: [
            { charTypeName: CharType.Word, qpcUthmaniHafs: 'فَإِنِّي', position: 1 },
            { charTypeName: CharType.Word, qpcUthmaniHafs: 'قَرِيبٌ', position: 2 },
            { charTypeName: CharType.End, qpcUthmaniHafs: '١٨٦', position: 3 },
          ],
          translations: [
            { id: 1, languageId: 38, text: 'Indeed I am near.<sup foot_note="42">1</sup>' },
          ],
        },
      ],
    });
    renderCard();
    expect(screen.getByTestId('living-ayah-card').getAttribute('data-fallback')).toBe('false');
    const arabic = screen.getByTestId('living-ayah-arabic');
    expect(arabic.textContent).toBe('فَإِنِّي قَرِيبٌ');
    expect(arabic.getAttribute('dir')).toBe('rtl');
    expect(arabic.getAttribute('lang')).toBe('ar');
    expect(arabic.getAttribute('translate')).toBe('no');
    expect(screen.getByTestId('living-ayah-translation').textContent).toBe('Indeed I am near.');
    expect(screen.getByTestId('living-ayah-reference').textContent).toContain('Al-Baqarah|2:186');
    expect(screen.getByTestId('living-ayah-read-link').getAttribute('href')).toBe(
      '/al-baqarah?startingVerse=186',
    );
  });

  it('falls back cleanly to 94:6 when API returns an error', () => {
    mockVerseState(undefined, new Error('Offline'));
    renderCard();
    expect(screen.getByTestId('living-ayah-card').getAttribute('data-fallback')).toBe('true');
    expect(screen.getByTestId('living-ayah-arabic').textContent).toBe(FALLBACK_AYAH_ARABIC);
    expect(screen.getByTestId('living-ayah-translation').textContent).toBe(
      'hero.fallback-translation',
    );
    expect(screen.getByTestId('living-ayah-read-link').getAttribute('href')).toBe(
      '/ash-sharh?startingVerse=6',
    );
  });

  it('sets RTL translation direction and localized RTL verse reference in Persian', () => {
    mockUseTranslation.mockReturnValue({
      lang: 'fa',
      t: (key: string, params?: Record<string, string>) =>
        params ? `${key}:${Object.values(params).join('|')}` : key,
    });
    mockVerseState({
      verses: [
        {
          id: 6096,
          verseNumber: 6,
          chapterId: 94,
          verseKey: '94:6',
          textUthmani: FALLBACK_AYAH_ARABIC,
          words: [],
          translations: [{ id: 1, languageId: 43, text: 'همانا با دشواری آسانی است' }],
        },
      ],
    });
    renderCard();
    expect(screen.getByTestId('living-ayah-translation').getAttribute('dir')).toBe('rtl');
    expect(screen.getByTestId('living-ayah-reference').textContent).toContain('۶:۹۴');
  });
});
