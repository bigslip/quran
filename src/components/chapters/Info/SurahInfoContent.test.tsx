import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SurahInfoContent from './SurahInfoContent';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => ({ surahInfoFontScale: 3 })),
}));

vi.mock('./useSurahInfo', () => ({
  default: () => ({
    chapterInfo: {
      source: 'Source <script>alert(1)</script>',
      text: '<p>Info body</p><svg onload="alert(1)"></svg>',
    },
    storedResources: [],
    selectedResourceId: null,
    error: null,
    isLoadingOrValidating: false,
    isError: false,
    isEmpty: false,
    mutate: vi.fn(),
    handleResourceChange: vi.fn(),
  }),
}));

vi.mock('@/components/chapters/ChapterIcon/ChapterIconContainer', () => ({
  default: () => <div />,
  ChapterIconsSize: { XMega: 'xmega' },
}));
vi.mock('@/components/QuranReader/ReadingView/StudyModeModal/FontSizeControl', () => ({
  default: () => <div />,
}));

describe('SurahInfoContent', () => {
  afterEach(cleanup);

  it('sanitizes chapterInfo source and text against XSS', () => {
    const { container } = render(
      <SurahInfoContent
        chapterId="1"
        chapter={
          {
            id: 1,
            transliteratedName: 'Al-Fatihah',
            versesCount: 7,
            revelationPlace: 'makkah',
          } as any
        }
      />,
    );

    expect(container.textContent).toContain('Info body');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
  });
});
