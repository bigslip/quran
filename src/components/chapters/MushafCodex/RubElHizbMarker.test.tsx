/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import RubElHizbMarker from './RubElHizbMarker';

describe('RubElHizbMarker', () => {
  afterEach(cleanup);

  it('renders the provided label inside a decorative 8-point Rub el Hizb SVG star', () => {
    // Arrange & Act
    const { container } = render(<RubElHizbMarker label="01" />);

    // Assert
    expect(screen.getByText('01')).toBeDefined();
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 36 36');
    expect(svg?.getAttribute('fill')).toBe('none');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');

    const rects = svg?.querySelectorAll('rect');
    expect(rects?.length).toBe(2);
    expect(rects?.[0].getAttribute('stroke')).toBe('currentColor');
    expect(rects?.[1].getAttribute('transform')).toBe('rotate(45 18 18)');
  });

  it('applies md size class by default and sm size class when requested', () => {
    // Arrange & Act
    const { container: mdContainer } = render(<RubElHizbMarker label="18" />);
    const { container: smContainer } = render(<RubElHizbMarker label="114" size="sm" />);

    // Assert
    const mdRoot = mdContainer.firstElementChild;
    const smRoot = smContainer.firstElementChild;
    expect(mdRoot?.className).toMatch(/md/);
    expect(smRoot?.className).toMatch(/sm/);
  });

  it('forwards custom className and renders localized numerals without altering text', () => {
    // Arrange & Act
    const { container } = render(
      <RubElHizbMarker label="۱۱۴" size="sm" className="custom-marker" />,
    );

    // Assert
    expect(screen.getByText('۱۱۴')).toBeDefined();
    expect(container.firstElementChild?.className).toContain('custom-marker');
  });
});
