/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import ManuscriptFrame from './ManuscriptFrame';

describe('ManuscriptFrame', () => {
  afterEach(cleanup);

  it('renders children inside a div container by default', () => {
    // Arrange & Act
    render(
      <ManuscriptFrame data-testid="codex-frame">
        <p>Al-Fatihah</p>
      </ManuscriptFrame>,
    );

    // Assert
    const frame = screen.getByTestId('codex-frame');
    expect(frame.tagName).toBe('DIV');
    expect(screen.getByText('Al-Fatihah')).toBeDefined();
  });

  it('renders as a section landmark with aria-label and data-testid when specified', () => {
    // Arrange & Act
    render(
      <ManuscriptFrame as="section" aria-label="Mushaf Codex" data-testid="codex-section">
        <span>Surah index</span>
      </ManuscriptFrame>,
    );

    // Assert
    const section = screen.getByRole('region', { name: 'Mushaf Codex' });
    expect(section.tagName).toBe('SECTION');
    expect(section.getAttribute('data-testid')).toBe('codex-section');
  });

  it('marks the inner frame and four 18x18 corner SVG flourishes as decorative', () => {
    // Arrange & Act
    const { container } = render(
      <ManuscriptFrame data-testid="decorated-frame">
        <span>Content</span>
      </ManuscriptFrame>,
    );

    // Assert
    const frame = screen.getByTestId('decorated-frame');
    const decorativeLayers = frame.querySelectorAll(':scope > [aria-hidden="true"]');
    expect(decorativeLayers.length).toBe(2);

    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(4);
    svgs.forEach((svg) => {
      expect(svg.getAttribute('viewBox')).toBe('0 0 18 18');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
      expect(svg.querySelector('path')?.getAttribute('d')).toBe(
        'M 1 17 L 1 9 C 5.5 9 9 5.5 9 1 L 17 1',
      );
      expect(svg.querySelector('circle')?.getAttribute('r')).toBe('1.1');
    });
  });

  it('applies custom className and innerClassName to the frame and content wrapper', () => {
    // Arrange & Act
    render(
      <ManuscriptFrame
        className="custom-outer"
        innerClassName="custom-inner"
        data-testid="styled-frame"
      >
        <span data-testid="frame-child">Inner content</span>
      </ManuscriptFrame>,
    );

    // Assert
    const frame = screen.getByTestId('styled-frame');
    const contentWrapper = screen.getByTestId('frame-child').parentElement;
    expect(frame.className).toContain('custom-outer');
    expect(contentWrapper?.className).toContain('custom-inner');
  });
});
