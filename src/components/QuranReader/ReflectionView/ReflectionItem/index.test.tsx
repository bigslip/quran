import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ReflectionItem from './index';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => ({ reflectionFontScale: 3, lessonFontScale: 3 })),
}));

vi.mock('@/hooks/useObserveElement', () => ({ default: vi.fn() }));
vi.mock('./AuthorInfo', () => ({ default: () => <div /> }));
vi.mock('./HeaderMenu', () => ({ default: () => <div /> }));
vi.mock('./SocialInteraction', () => ({ default: () => <div /> }));
vi.mock('@/components/Verse/VerseAndTranslation', () => ({ default: () => <div /> }));

describe('ReflectionItem', () => {
  afterEach(cleanup);

  it('sanitizes reflection body against XSS', () => {
    const { container } = render(
      <ReflectionItem
        selectedChapterId="1"
        selectedVerseNumber="1"
        reflection={
          {
            id: 1,
            createdAt: '2026-01-01',
            body: 'Peace <script>alert(1)</script><img src=x onerror=alert(1)>',
            languageId: 1,
            references: [],
          } as any
        }
      />,
    );

    expect(container.textContent).toContain('Peace');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
