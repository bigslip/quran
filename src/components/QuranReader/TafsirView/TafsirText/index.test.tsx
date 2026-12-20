import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TafsirText from './index';

vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => ({ tafsirFontScale: 3 })),
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: () => ({ actions: { onSettingsChange: vi.fn() }, isLoading: false }),
}));

vi.mock('@/dls/Counter/Counter', () => ({ default: () => <div /> }));
vi.mock('@/dls/Spinner/SpinnerContainer', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe('TafsirText', () => {
  afterEach(cleanup);

  it('sanitizes tafsir HTML and removes dangerous scripts and handlers', () => {
    const { container } = render(
      <TafsirText
        direction="ltr"
        languageCode="en"
        shouldShowFontControl={false}
        text={'<p>Tafsir</p><script>alert(1)</script><a href="javascript:alert(1)">bad</a>'}
      />,
    );

    expect(container.querySelector('p')?.textContent).toBe('Tafsir');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('a')?.getAttribute('href')).toBeNull();
  });
});
