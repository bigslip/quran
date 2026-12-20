import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import TranslationAndReference from './TranslationAndReference';

import TranslationText from './index';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));

vi.mock('@/utils/eventLogger', () => ({ logButtonClick: vi.fn() }));
vi.mock('src/api', () => ({ getFootnote: vi.fn() }));

vi.mock('./FootnoteAndSubFootnote', () => ({ default: () => <div data-testid="footnote" /> }));

describe('TranslationText', () => {
  afterEach(cleanup);
  it('renders correctly and spreads props', () => {
    render(
      <TranslationText
        translationFontScale={3}
        text="text"
        languageId={38}
        data-testid="translation-text"
        aria-hidden="true"
      />,
    );
    const el = screen.getByTestId('translation-text');
    expect(el).toBeTruthy();
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it('sanitizes XSS while preserving sup[foot_note] in TranslationAndReference', () => {
    const { container } = render(
      <TranslationAndReference
        text={
          'Verse text<sup foot_note="12">1</sup><script>alert(1)</script><img src=x onerror=alert(1)>'
        }
        fontClass=""
        direction="ltr"
        onTextClicked={vi.fn()}
        lang="en"
        languageCode="en"
      />,
    );
    expect(container.querySelector('sup')?.getAttribute('foot_note')).toBe('12');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });
});
