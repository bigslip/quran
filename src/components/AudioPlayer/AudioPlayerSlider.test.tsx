import React from 'react';

import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

import AudioPlayerSlider from './AudioPlayerSlider';

const mockDirection = vi.fn(() => 'ltr');
const mockAudioState = {
  elapsed: 30,
  downloadProgress: 60,
  duration: 120,
};

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, query?: unknown, options?: { default?: string }) =>
      options?.default || key || String(query ?? ''),
  }),
}));

vi.mock('@/hooks/useDirection', () => ({
  default: () => mockDirection(),
}));

vi.mock('@xstate/react', () => ({
  useSelector: (
    ...[, selector]: [unknown, (state: { context: typeof mockAudioState }) => unknown]
  ) => selector({ context: mockAudioState }),
}));

vi.mock('@/dls/Slider', () => ({
  default: ({
    direction,
    max,
    value,
    label,
    trackOverlay,
  }: {
    direction?: string;
    max?: number;
    value?: number[];
    label?: string;
    trackOverlay?: React.ReactNode;
  }) => (
    <div
      data-testid="slider"
      data-direction={direction}
      data-max={max}
      data-value={value?.[0]}
      aria-label={label}
    >
      {trackOverlay}
    </div>
  ),
  Direction: { ltr: 'ltr', rtl: 'rtl' },
}));

describe('AudioPlayerSlider', () => {
  beforeEach(() => {
    mockDirection.mockReturnValue('ltr');
    mockAudioState.elapsed = 30;
    mockAudioState.downloadProgress = 60;
    mockAudioState.duration = 120;
  });

  afterEach(cleanup);

  it('renders a single interactive top-edge slider with direction and buffered overlay', () => {
    render(
      <AudioPlayerSlider
        data-testid="audio-player-slider"
        aria-hidden="true"
        className="extra-class"
      />,
    );

    const el = screen.getByTestId('audio-player-slider');
    expect(el).toBeTruthy();
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.classList.contains('extra-class')).toBe(true);

    const sliders = screen.getAllByTestId('slider');
    expect(sliders).toHaveLength(1);
    expect(sliders[0].getAttribute('data-direction')).toBe('ltr');
    expect(sliders[0].getAttribute('data-max')).toBe('120');
    expect(sliders[0].getAttribute('data-value')).toBe('30');
    expect(sliders[0].getAttribute('aria-label')).toBe('Audio progress');

    const bufferedBar = sliders[0].querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(bufferedBar).toBeTruthy();
    expect(bufferedBar.style.inlineSize).toBe('50%');
  });

  it('forwards rtl direction to the slider', () => {
    mockDirection.mockReturnValue('rtl');

    render(<AudioPlayerSlider />);

    expect(screen.getByTestId('slider').getAttribute('data-direction')).toBe('rtl');
  });

  it('clamps buffered track width safely when duration is zero', () => {
    mockAudioState.elapsed = 0;
    mockAudioState.downloadProgress = 45;
    mockAudioState.duration = 0;

    render(<AudioPlayerSlider />);

    const bufferedBar = screen
      .getByTestId('slider')
      .querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(bufferedBar.style.inlineSize).toBe('0%');
  });
});
