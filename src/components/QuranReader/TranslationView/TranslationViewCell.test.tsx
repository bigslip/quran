import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TranslationViewCell from './TranslationViewCell';

let mockIsHighlighted = false;

vi.mock('@xstate/react', () => ({
  useSelector: vi.fn(() => mockIsHighlighted),
}));
vi.mock('react-redux', () => ({ useSelector: vi.fn(() => false) }));

vi.mock('@/components/Onboarding/OnboardingProvider', () => ({
  useOnboarding: () => ({ isActive: false }),
}));
vi.mock('@/hooks/useNavbarAutoHide', () => ({ default: () => false }));
vi.mock('@/hooks/useObserveElement', () => ({ default: () => false }));
vi.mock('@/hooks/useScrollWithContextMenuOffset', () => ({
  default: () => [vi.fn(), { current: null }],
}));

vi.mock('./BottomActions', () => ({ default: () => <div data-testid="bottom-actions" /> }));
vi.mock('./TopActions', () => ({ default: () => <div data-testid="top-actions" /> }));
vi.mock('./TranslationText', () => ({ default: () => <div data-testid="translation-text" /> }));
vi.mock('@/components/Verse/VerseText', () => ({
  default: () => <div data-testid="verse-text" />,
}));
vi.mock('@/dls/Separator/Separator', () => ({ default: () => <div data-testid="separator" /> }));
vi.mock('@/redux/slices/AudioPlayer/state', () => ({
  selectEnableAutoScrolling: vi.fn(),
}));
vi.mock('@/redux/slices/QuranReader/studyMode', () => ({
  selectStudyModeIsOpen: vi.fn(),
}));

const mockVerse = {
  id: 1,
  verseKey: '1:1',
  verseNumber: 1,
  chapterId: 1,
  words: [],
  translations: [{ id: 1, text: 'In the Name of Allah', languageId: 1 }],
};

const mockStyles = {
  quranTextFontScale: 3,
  quranFont: 'qpc_uthmani_hafs',
  mushafLines: '16_lines',
  translationFontScale: 3,
};

describe('TranslationViewCell', () => {
  beforeEach(() => {
    mockIsHighlighted = false;
  });

  afterEach(cleanup);

  it('renders idle verse without ManuscriptCorners and preserves RTL Arabic attributes', () => {
    const { container } = render(
      <TranslationViewCell
        verse={mockVerse as never}
        quranReaderStyles={mockStyles as never}
        verseIndex={0}
        data-testid="translation-view-cell"
        aria-hidden="true"
      />,
    );

    const el = screen.getByTestId('translation-view-cell');
    expect(el).toBeTruthy();
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.className).not.toMatch(/highlighted/);
    expect(screen.queryByTestId('manuscript-corners')).toBeNull();
    expect(screen.queryByTestId('active-ayah-inner-frame')).toBeNull();

    const arabicContainer = container.querySelector('[lang="ar"][translate="no"]');
    expect(arabicContainer?.getAttribute('dir')).toBe('rtl');
  });

  it('renders illuminated active frame and ManuscriptCorners only when highlighted', () => {
    mockIsHighlighted = true;

    render(
      <TranslationViewCell
        verse={mockVerse as never}
        quranReaderStyles={mockStyles as never}
        verseIndex={1}
      />,
    );

    const verseEl = screen.getByTestId('verse-1:1');
    expect(verseEl.className).toMatch(/highlighted/);

    const innerFrame = screen.getByTestId('active-ayah-inner-frame');
    expect(innerFrame).toBeTruthy();
    expect(innerFrame.getAttribute('aria-hidden')).toBe('true');

    const corners = screen.getByTestId('manuscript-corners');
    expect(corners).toBeTruthy();
    expect(corners.getAttribute('aria-hidden')).toBe('true');
  });
});
