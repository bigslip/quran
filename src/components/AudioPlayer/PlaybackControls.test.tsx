import React from 'react';

import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import PlaybackControls from './PlaybackControls';

vi.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en' }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ lang: 'en', t: (key: string) => key }),
}));

const mockSnapshot = {
  context: {
    elapsed: 24,
    duration: 318,
  },
  hasTag: () => false,
};

vi.mock('@xstate/react', () => ({
  useSelector: (...[, selector]: [unknown, (state: typeof mockSnapshot) => unknown]) =>
    selector(mockSnapshot),
}));

vi.mock('@/hooks/useGetChaptersData', () => ({ default: () => ({}) }));

vi.mock('./Buttons/PlayPauseButton', () => ({
  default: () => <button type="button" aria-label="play" data-testid="play-pause-stub" />,
}));
vi.mock('./SeekButton', () => ({
  default: ({ type }: { type: string }) => (
    <button type="button" aria-label={type} data-testid={`seek-${type}`} />
  ),
  SeekButtonType: { PrevAyah: 'prevAyah', NextAyah: 'nextAyah' },
}));

describe('PlaybackControls', () => {
  afterEach(cleanup);

  it('renders elapsed time, prev/play/next transport, duration, and spreads props', () => {
    render(
      <PlaybackControls
        data-testid="playback-controls"
        aria-hidden="true"
        className="extra-class"
      />,
    );

    const el = screen.getByTestId('playback-controls');
    expect(el).toBeTruthy();
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.classList.contains('extra-class')).toBe(true);

    expect(screen.getByTestId('audio-elapsed').textContent).toBe('00:24');
    expect(screen.getByTestId('audio-duration').textContent).toBe('05:18');
    expect(screen.getByTestId('seek-prevAyah')).toBeTruthy();
    expect(screen.getByTestId('play-pause-stub')).toBeTruthy();
    expect(screen.getByTestId('seek-nextAyah')).toBeTruthy();
  });
});
