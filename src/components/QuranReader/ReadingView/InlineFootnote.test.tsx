import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import InlineFootnote from './InlineFootnote';

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en' }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('@/icons/close.svg', () => ({ default: () => <svg /> }));

describe('InlineFootnote', () => {
  afterEach(cleanup);

  it('sanitizes footnoteText against scripts and event handlers', () => {
    const { container } = render(
      <InlineFootnote
        footnoteName="1"
        footnoteText="Note <b>here</b><script>alert(1)</script><img src=x onerror=alert(1)>"
        isLoading={false}
        direction="ltr"
        onClose={vi.fn()}
      />,
    );

    expect(container.querySelector('b')?.textContent).toBe('here');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
