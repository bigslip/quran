/* eslint-disable i18next/no-literal-string */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { interpret } from 'xstate';

import LivingAyahListenButton from './LivingAyahListenButton';

import { audioPlayerMachine } from 'src/xstate/actors/audioPlayer/audioPlayerMachine';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    lang: 'en',
    t: (key: string, params?: Record<string, string>) =>
      params ? `${key}:${Object.values(params).join('|')}` : key,
  }),
}));

vi.mock('@/icons/play-arrow.svg', () => ({ default: () => <svg data-testid="play-icon" /> }));
vi.mock('@/icons/pause.svg', () => ({ default: () => <svg data-testid="pause-icon" /> }));
vi.mock('@/utils/eventLogger', () => ({ logButtonClick: vi.fn() }));

const createMockAudioService = ({
  isPlaying = false,
  isLoading = false,
  surah = 94,
  ayahNumber = 6,
} = {}) => {
  const snapshot = {
    context: { surah, ayahNumber },
    matches: (value: string) => isPlaying && value === 'VISIBLE.AUDIO_PLAYER_INITIATED.PLAYING',
    hasTag: (tag: string) => isLoading && tag === 'loading',
  };
  return {
    send: vi.fn(),
    state: snapshot,
    getSnapshot: () => snapshot,
    subscribe: () => ({ unsubscribe: vi.fn() }),
  };
};

const renderListenButton = (audioService: unknown) =>
  render(
    <AudioPlayerMachineContext.Provider value={audioService as any}>
      <LivingAyahListenButton chapter={94} verse={6} verseKey="94:6" surahName="Ash-Sharh" />
    </AudioPlayerMachineContext.Provider>,
  );

describe('LivingAyahListenButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(cleanup);

  it('dispatches PLAY_AYAH when clicked while idle', () => {
    const audioService = createMockAudioService({ isPlaying: false });
    renderListenButton(audioService);

    const btn = screen.getByTestId('living-ayah-listen-btn');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.getAttribute('aria-label')).toBe('hero.listen-ayah-aria:Ash-Sharh|6');
    expect(screen.getByTestId('play-icon')).toBeTruthy();

    fireEvent.click(btn);
    expect(audioService.send).toHaveBeenCalledWith({ type: 'PLAY_AYAH', surah: 94, ayahNumber: 6 });
  });

  it('dispatches TOGGLE when clicked while this ayah is playing', () => {
    const audioService = createMockAudioService({ isPlaying: true, surah: 94, ayahNumber: 6 });
    renderListenButton(audioService);

    const btn = screen.getByTestId('living-ayah-listen-btn');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.getAttribute('aria-label')).toBe('hero.pause-ayah-aria:Ash-Sharh|6');
    expect(screen.getByTestId('pause-icon')).toBeTruthy();

    fireEvent.click(btn);
    expect(audioService.send).toHaveBeenCalledWith({ type: 'TOGGLE' });
  });

  it('disables button and displays loading state when audio is loading', () => {
    const audioService = createMockAudioService({ isLoading: true, surah: 94, ayahNumber: 6 });
    renderListenButton(audioService);

    const btn = screen.getByTestId('living-ayah-listen-btn') as HTMLButtonElement;
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.getAttribute('aria-label')).toBe('hero.loading-ayah-audio');
    expect(btn.disabled).toBe(true);

    fireEvent.click(btn);
    expect(audioService.send).not.toHaveBeenCalled();
  });

  it('transitions the real XState audioPlayerMachine from HIDDEN to VISIBLE on click', () => {
    const realService = interpret(
      audioPlayerMachine.withConfig({
        services: { fetchReciter: () => new Promise(() => {}) },
      }),
    ).start();

    try {
      renderListenButton(realService);
      expect(realService.getSnapshot().matches('HIDDEN')).toBe(true);

      fireEvent.click(screen.getByTestId('living-ayah-listen-btn'));

      const state = realService.getSnapshot();
      expect(state.matches('VISIBLE')).toBe(true);
      expect(state.context.surah).toBe(94);
      expect(state.context.ayahNumber).toBe(6);
    } finally {
      realService.stop();
    }
  });
});
