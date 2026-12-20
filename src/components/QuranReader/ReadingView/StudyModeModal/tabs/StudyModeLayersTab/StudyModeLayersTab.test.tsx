import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import StudyModeLayersTab from './index';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => ({ layersFontScale: 3 })),
}));

vi.mock('./hooks/useLayeredTranslationData', () => ({
  default: () => ({
    data: {
      resource: { description: 'desc' },
      collapsedTokens: [
        { type: 'text', html: 'Safe <script>alert(1)</script><sup foot_note="5">1</sup>' },
      ],
      expandedTokens: [],
      groups: [],
    },
    isLoading: false,
    error: null,
    hasData: true,
    refetch: vi.fn(),
  }),
}));

vi.mock('./LayerControls', () => ({ default: () => <div /> }));

describe('StudyModeLayersTab', () => {
  afterEach(cleanup);

  it('sanitizes token HTML while preserving sup[foot_note]', () => {
    const { container } = render(<StudyModeLayersTab chapterId="1" verseNumber="1" />);

    expect(container.textContent).toContain('Safe');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('sup')?.getAttribute('foot_note')).toBe('5');
  });
});
