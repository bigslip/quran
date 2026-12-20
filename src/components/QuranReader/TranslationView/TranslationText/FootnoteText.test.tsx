import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import FootnoteText from './FootnoteText';

import Footnote from 'types/Footnote';

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en' }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('@/icons/close.svg', () => ({ default: () => <svg /> }));

describe('FootnoteText', () => {
  afterEach(cleanup);

  it('sanitizes footnote text while preserving safe verse links', () => {
    const footnote: Footnote = {
      id: 1,
      text: 'See 1:1 <script>alert(1)</script>',
      languageId: 38,
    };
    const { container } = render(
      <FootnoteText footnoteName="1" footnote={footnote} onCloseClicked={vi.fn()} />,
    );

    expect(container.querySelector('script')).toBeNull();
    const link = container.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/1:1');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
