import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HadithContent from './HadithContent';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

describe('HadithContent', () => {
  afterEach(cleanup);

  it('sanitizes English and Arabic hadith HTML while preserving data-lang="ar"', () => {
    const { container } = render(
      <HadithContent
        enBody="Hadith EN <script>alert(1)</script>"
        arBody="حديث <svg onload=alert(1)></svg>"
      />,
    );

    expect(container.textContent).toContain('Hadith EN');
    expect(container.querySelector('script')).toBeNull();

    fireEvent.click(screen.getByRole('button'));
    const arDiv = container.querySelector('[data-lang="ar"]');
    expect(arDiv).not.toBeNull();
    expect(arDiv?.textContent).toContain('حديث');
    expect(arDiv?.querySelector('svg')).toBeNull();
  });
});
