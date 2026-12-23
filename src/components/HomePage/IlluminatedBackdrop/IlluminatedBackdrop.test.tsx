import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import IlluminatedBackdrop from './IlluminatedBackdrop';

const CHILD_LABEL = 'Illuminated Opening';
const STAGE_LABEL = 'Stage';

afterEach(() => {
  cleanup();
});

describe('IlluminatedBackdrop', () => {
  it('renders children inside the foreground container', () => {
    render(
      <IlluminatedBackdrop>
        <div data-testid="hero-child">{CHILD_LABEL}</div>
      </IlluminatedBackdrop>,
    );

    const child = screen.getByTestId('hero-child');
    expect(child).toBeTruthy();
    expect(screen.getByText(CHILD_LABEL)).toBeTruthy();
  });

  it('marks the decorative Shamsa SVG and backdrop layer as aria-hidden', () => {
    const { container } = render(
      <IlluminatedBackdrop>
        <span>{CHILD_LABEL}</span>
      </IlluminatedBackdrop>,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');

    const hiddenParent = svg?.closest('[aria-hidden="true"]');
    expect(hiddenParent).toBeTruthy();
  });

  it('applies custom className and contentClassName props', () => {
    const { container } = render(
      <IlluminatedBackdrop className="custom-stage" contentClassName="custom-stage-content">
        <span>{STAGE_LABEL}</span>
      </IlluminatedBackdrop>,
    );

    expect(container.querySelector('.custom-stage')).toBeTruthy();
    expect(container.querySelector('.custom-stage-content')).toBeTruthy();
  });
});
