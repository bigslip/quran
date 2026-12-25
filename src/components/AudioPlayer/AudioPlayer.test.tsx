/* eslint-disable max-lines */
import React from 'react';

import { cleanup, render, fireEvent } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';

import AudioPlayer from './AudioPlayer';

import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

vi.mock('next/dynamic', () => ({
  default: () => {
    const Stub = () => <div data-testid="audio-player-body-stub" />;
    return Stub;
  },
}));

vi.mock('@/components/Onboarding/OnboardingProvider', () => ({
  useOnboarding: () => ({ isActive: false }),
}));

vi.mock('react-redux', () => ({
  useSelector: () => false,
}));

vi.mock('@xstate/react', () => ({
  useSelector: (service: unknown, selector: (state: unknown) => unknown) => {
    return selector({ matches: (val: string) => val === 'VISIBLE' });
  },
}));

vi.mock('@/utils/datetime', () => ({
  milliSecondsToSeconds: (ms: number) => ms / 1000,
}));

interface MockSnapshot {
  matches: (stateValue: string) => boolean;
  context?: {
    audioData?: { duration: number } | null;
    pendingSeekTime?: number | null;
  };
}

const createMockAudioService = (
  statePath: string,
  contextOverrides: Partial<NonNullable<MockSnapshot['context']>> = {},
) => {
  const send = vi.fn();
  const getSnapshot = (): MockSnapshot => ({
    matches: (val: string) => val === statePath,
    context: {
      audioData: { duration: 10_000 },
      pendingSeekTime: null,
      ...contextOverrides,
    },
  });
  return {
    send,
    getSnapshot,
    state: {
      hasTag: () => false,
    },
  };
};

describe('AudioPlayer', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const renderWithService = (audioService: ReturnType<typeof createMockAudioService>) => {
    const result = render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <AudioPlayer />
      </AudioPlayerMachineContext.Provider>,
    );
    audioService.send.mockClear();
    return result;
  };

  describe('onPlay guard', () => {
    it('pauses audio and does not send PLAY when machine is not in PLAYING state', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      const pauseSpy = vi.fn();
      audioEl.pause = pauseSpy;

      fireEvent.play(audioEl);

      expect(pauseSpy).toHaveBeenCalled();
      expect(audioService.send).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'PLAY' }));
    });

    it('sends PLAY when machine is in PLAYING state', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      fireEvent.play(audioEl);

      expect(audioService.send).toHaveBeenCalledWith({ type: 'PLAY' });
    });
  });

  describe('onTimeUpdate guard', () => {
    it('does not send WAITING or CAN_PLAY when machine is not in PLAYING state', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      Object.defineProperty(audioEl, 'currentTime', { value: 3, writable: true });
      Object.defineProperty(audioEl, 'buffered', {
        value: { length: 1, end: () => 2 },
        writable: true,
      });

      fireEvent.timeUpdate(audioEl);

      expect(audioService.send).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'WAITING' }),
      );
      expect(audioService.send).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'CAN_PLAY' }),
      );
      expect(audioService.send).toHaveBeenCalledWith({ type: 'UPDATE_TIMING' });
    });
  });

  describe('audio element attributes & metadata', () => {
    it('does not set the autoPlay attribute on the audio element', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PAUSED.ACTIVE');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      expect(audioEl.hasAttribute('autoplay')).toBe(false);
      expect(audioEl.autoplay).toBe(false);
    });

    it('sends METADATA_LOADED on loadedmetadata when not fetching audio data', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      fireEvent.loadedMetadata(audioEl);

      expect(audioService.send).toHaveBeenCalledWith({ type: 'METADATA_LOADED' });
    });
  });

  describe('stale DOM event guards during reciter/audio fetch states', () => {
    const fetchingStates = [
      'VISIBLE.LOADING_RECITER_DATA',
      'VISIBLE.LOADING_RECITER_DATA_AND_PAUSE',
      'VISIBLE.LOADING_CUSTOM_RECITER_DATA',
      'VISIBLE.LOADING_REPEAT_DATA',
    ];

    it.each(fetchingStates)(
      'suppresses pause, timeupdate, canplay, progress, ended, and loadedmetadata while in %s',
      (statePath) => {
        const audioService = createMockAudioService(statePath);
        renderWithService(audioService);

        const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
        fireEvent.pause(audioEl);
        fireEvent.timeUpdate(audioEl);
        fireEvent.canPlay(audioEl);
        fireEvent.progress(audioEl);
        fireEvent.ended(audioEl);
        fireEvent.loadedMetadata(audioEl);

        expect(audioService.send).not.toHaveBeenCalled();
      },
    );
  });

  describe('onPause guard during PLAYING.LOADING', () => {
    it('suppresses PAUSE when readyState < 1 during PLAYING.LOADING', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING');
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      Object.defineProperty(audioEl, 'readyState', { value: 0, configurable: true });

      fireEvent.pause(audioEl);

      expect(audioService.send).not.toHaveBeenCalledWith({ type: 'PAUSE' });
    });

    it('suppresses PAUSE when pendingSeekTime is set during PLAYING.LOADING', () => {
      const audioService = createMockAudioService(
        'VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING',
        { pendingSeekTime: 12 },
      );
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      Object.defineProperty(audioEl, 'readyState', { value: 4, configurable: true });

      fireEvent.pause(audioEl);

      expect(audioService.send).not.toHaveBeenCalledWith({ type: 'PAUSE' });
    });

    it('sends PAUSE during PLAYING.LOADING once readyState >= 1 and pendingSeekTime is null', () => {
      const audioService = createMockAudioService(
        'VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING.LOADING',
        { pendingSeekTime: null },
      );
      renderWithService(audioService);

      const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
      Object.defineProperty(audioEl, 'readyState', { value: 2, configurable: true });

      fireEvent.pause(audioEl);

      expect(audioService.send).toHaveBeenCalledWith({ type: 'PAUSE' });
    });
  });

  describe('prop forwarding', () => {
    it('renders a landmark region with an accessible label', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING');
      const { getByTestId } = renderWithService(audioService);

      const dock = getByTestId('audio-player-body');
      expect(dock.getAttribute('role')).toBe('region');
      expect(dock.getAttribute('aria-label')).toBeTruthy();
    });

    it('spreads attributes to the wrapper element', () => {
      const audioService = createMockAudioService('VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING');
      const { getByTestId } = render(
        <AudioPlayerMachineContext.Provider
          value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
        >
          <AudioPlayer
            aria-hidden="true"
            data-testid="audio-player-wrapper"
            className="extra-class"
          />
        </AudioPlayerMachineContext.Provider>,
      );
      const el = getByTestId('audio-player-wrapper');
      expect(el.getAttribute('aria-hidden')).toBe('true');
      expect(el.classList.contains('extra-class')).toBe(true);
    });
  });
});
