/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import SurahCalligraphy, { formatSurahGlyphCode } from './SurahCalligraphy';

describe('formatSurahGlyphCode', () => {
  it('zero-pads single and double digit chapter IDs to 3 characters', () => {
    // Arrange & Act & Assert
    expect(formatSurahGlyphCode(1)).toBe('001');
    expect(formatSurahGlyphCode(9)).toBe('009');
    expect(formatSurahGlyphCode(18)).toBe('018');
    expect(formatSurahGlyphCode(114)).toBe('114');
  });

  it('handles string inputs, already padded values, and surrounding whitespace', () => {
    // Arrange & Act & Assert
    expect(formatSurahGlyphCode('1')).toBe('001');
    expect(formatSurahGlyphCode('01')).toBe('001');
    expect(formatSurahGlyphCode('001')).toBe('001');
    expect(formatSurahGlyphCode(' 36 ')).toBe('036');
    expect(formatSurahGlyphCode('114')).toBe('114');
  });
});

describe('SurahCalligraphy', () => {
  afterEach(cleanup);

  it('renders zero-padded glyph code with translate="no" and aria-hidden="true"', () => {
    // Arrange & Act
    const { container } = render(<SurahCalligraphy chapterId={18} />);

    // Assert
    const glyph = container.firstElementChild;
    expect(glyph?.tagName).toBe('SPAN');
    expect(glyph?.textContent).toBe('018');
    expect(glyph?.getAttribute('translate')).toBe('no');
    expect(glyph?.getAttribute('aria-hidden')).toBe('true');
    expect(glyph?.className).toMatch(/md/);
  });

  it('supports sm and lg size variants and custom className', () => {
    // Arrange & Act
    const { container: smContainer } = render(
      <SurahCalligraphy chapterId="1" size="sm" className="custom-glyph" />,
    );
    const { container: lgContainer } = render(<SurahCalligraphy chapterId={114} size="lg" />);

    // Assert
    const smGlyph = smContainer.firstElementChild;
    const lgGlyph = lgContainer.firstElementChild;
    expect(smGlyph?.textContent).toBe('001');
    expect(smGlyph?.className).toMatch(/sm/);
    expect(smGlyph?.className).toContain('custom-glyph');
    expect(lgGlyph?.textContent).toBe('114');
    expect(lgGlyph?.className).toMatch(/lg/);
  });
});
