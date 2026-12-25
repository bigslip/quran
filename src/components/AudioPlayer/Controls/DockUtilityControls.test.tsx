/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DockUtilityControls from './DockUtilityControls';

import { TestId } from '@/tests/test-ids';
import { Direction } from '@/utils/locale';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

const mockOnXstateSettingsChange = vi.fn(
  (
    ...[, , action, , , onSuccess]: [
      string,
      unknown,
      () => void,
      () => void,
      unknown,
      (() => void)?,
    ]
  ) => {
    action();
    onSuccess?.();
  },
);
const mockOnSettingsChange = vi.fn();
const mockDirection = vi.fn(() => Direction.LTR);
const mockReduxState = {
  enableAutoScrolling: true,
  showTooltipWhenPlayingAudio: false,
  tooltipContentType: ['translation'],
  isDownloadingAudio: false,
};

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    lang: 'en',
    t: (key: string, query?: unknown, options?: { default?: string }) =>
      options?.default ?? (query ? key : key),
  }),
}));

vi.mock('next-translate/Trans', () => ({
  default: ({ i18nKey }: { i18nKey: string }) => <span>{i18nKey}</span>,
}));

vi.mock('@/hooks/useDirection', () => ({
  default: () => mockDirection(),
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: () => ({
    isLoading: false,
    actions: {
      onXstateSettingsChange: mockOnXstateSettingsChange,
      onSettingsChange: mockOnSettingsChange,
    },
  }),
}));

vi.mock('react-redux', () => ({
  useDispatch: () => vi.fn(),
  useSelector: (selector: (state: unknown) => unknown) => {
    const fnName = selector.name;
    if (fnName.includes('AutoScrolling')) return mockReduxState.enableAutoScrolling;
    if (fnName.includes('TooltipWhenPlaying')) return mockReduxState.showTooltipWhenPlayingAudio;
    if (fnName.includes('TooltipContentType')) return mockReduxState.tooltipContentType;
    if (fnName.includes('IsTooltipContentEnabled')) return true;
    if (fnName.includes('DownloadingAudio')) return mockReduxState.isDownloadingAudio;
    return false;
  },
}));

vi.mock('@xstate/react', () => ({
  useSelector: (
    service: { getSnapshot?: () => unknown } | undefined,
    selector: (state: unknown) => unknown,
  ) => selector(service?.getSnapshot ? service.getSnapshot() : undefined),
}));

vi.mock('@/dls/Tooltip', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ContentSide: { TOP: 'top', RIGHT: 'right', BOTTOM: 'bottom', LEFT: 'left' },
}));

vi.mock('@/dls/Slider', () => ({
  default: ({ direction, value }: { direction?: string; value?: number[] }) => (
    <div data-testid="volume-slider" data-direction={direction} data-value={value?.[0]} />
  ),
  Direction: { ltr: 'ltr', rtl: 'rtl' },
  SliderVariant: { Primary: 'primary', Secondary: 'secondary' },
}));

vi.mock('../RepeatAudioModal/RepeatAudioModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="repeat-audio-modal" /> : null,
}));

vi.mock('@/icons/tick.svg', () => ({ default: () => <svg data-testid="tick-icon" /> }));
vi.mock('@/icons/check.svg', () => ({ default: () => <svg data-testid="check-icon" /> }));
vi.mock('@/icons/repeat.svg', () => ({ default: () => <svg data-testid="repeat-icon" /> }));
vi.mock('@/icons/filter-bar.svg', () => ({ default: () => <svg data-testid="experience-icon" /> }));
vi.mock('@/icons/download.svg', () => ({ default: () => <svg data-testid="download-icon" /> }));
vi.mock('@/icons/close.svg', () => ({ default: () => <svg data-testid="close-icon" /> }));
vi.mock('@/icons/no-sound.svg', () => ({ default: () => <svg data-testid="no-sound-icon" /> }));
vi.mock('@/icons/volume-down.svg', () => ({
  default: () => <svg data-testid="volume-down-icon" />,
}));
vi.mock('@/icons/volume-up.svg', () => ({ default: () => <svg data-testid="volume-up-icon" /> }));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
  logValueChange: vi.fn(),
}));

const createMockAudioService = (contextOverrides: Record<string, unknown> = {}) => {
  const send = vi.fn();
  return {
    send,
    getSnapshot: () => ({
      context: {
        playbackRate: 1,
        surah: 67,
        volume: 0.8,
        repeatActor: null,
        audioData: { audioUrl: 'https://example.com/67.mp3' },
        ...contextOverrides,
      },
      hasTag: () => false,
    }),
  };
};

describe('DockUtilityControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDirection.mockReturnValue(Direction.LTR);
    mockReduxState.enableAutoScrolling = true;
    mockReduxState.showTooltipWhenPlayingAudio = false;
  });

  afterEach(cleanup);

  it('opens playback speed popover on 1 click, dispatches SET_PLAYBACK_SPEED, and closes', () => {
    const audioService = createMockAudioService({ playbackRate: 1 });
    render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <DockUtilityControls />
      </AudioPlayerMachineContext.Provider>,
    );

    const speedTrigger = screen.getByTestId(TestId.PLAYBACK_RATE_MENU);
    expect(speedTrigger.textContent).toBe('1.0×');

    fireEvent.click(speedTrigger);
    const option175 = screen.getByRole('menuitem', { name: /1\.75/ });
    fireEvent.click(option175);

    expect(audioService.send).toHaveBeenCalledWith({
      type: 'SET_PLAYBACK_SPEED',
      playbackRate: 1.75,
    });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens RepeatAudioModal on 1 click and shows active remaining repeat badge when repeatActor is active', () => {
    const mockRangeCycleActor = {
      getSnapshot: () => ({
        context: { totalRangeCycle: 3, currentRangeCycle: 1 },
      }),
    };
    const mockRepeatActor = {
      getSnapshot: () => ({
        context: { rangeCycleActor: mockRangeCycleActor },
      }),
    };
    const audioService = createMockAudioService({ repeatActor: mockRepeatActor });

    render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <DockUtilityControls />
      </AudioPlayerMachineContext.Provider>,
    );

    const repeatButton = screen.getByTestId(TestId.AUDIO_REPEAT_BUTTON);
    expect(screen.getByTestId('audio-repeat-count').textContent).toBe('3×');

    fireEvent.click(repeatButton);
    expect(screen.getByTestId('repeat-audio-modal')).toBeTruthy();
  });

  it('opens Experience popover on 1 click and toggles Auto-Scroll preference', () => {
    const audioService = createMockAudioService();
    render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <DockUtilityControls />
      </AudioPlayerMachineContext.Provider>,
    );

    fireEvent.click(screen.getByTestId(TestId.AUDIO_EXPERIENCE_BUTTON));
    const autoScrollCheckbox = screen.getByLabelText('audio.auto-scroll.title');
    fireEvent.click(autoScrollCheckbox);

    expect(mockOnSettingsChange).toHaveBeenCalled();
  });

  it('toggles mute via inline desktop volume button and forwards RTL direction to volume slider', () => {
    mockDirection.mockReturnValue(Direction.RTL);
    const audioService = createMockAudioService({ volume: 0.75 });
    render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <DockUtilityControls />
      </AudioPlayerMachineContext.Provider>,
    );

    const slider = screen.getByTestId('volume-slider');
    expect(slider.getAttribute('data-direction')).toBe('rtl');
    expect(slider.getAttribute('data-value')).toBe('75');

    fireEvent.click(screen.getByTestId('audio-volume-mute-toggle'));
    expect(audioService.send).toHaveBeenCalledWith({ type: 'UPDATE_VOLUME', volume: 0 });
  });

  it('hides Repeat and Experience controls and renders compact volume trigger in embedded Study Mode', () => {
    const audioService = createMockAudioService();
    render(
      <AudioPlayerMachineContext.Provider
        value={audioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <DockUtilityControls isEmbedded />
      </AudioPlayerMachineContext.Provider>,
    );

    expect(screen.getByTestId(TestId.PLAYBACK_RATE_MENU)).toBeTruthy();
    expect(screen.queryByTestId(TestId.AUDIO_REPEAT_BUTTON)).toBeNull();
    expect(screen.queryByTestId(TestId.AUDIO_EXPERIENCE_BUTTON)).toBeNull();
    expect(screen.getByTestId('audio-volume-popover-trigger')).toBeTruthy();
    expect(screen.getByTestId(TestId.AUDIO_DOWNLOAD_BUTTON)).toBeTruthy();
    expect(screen.getByTestId(TestId.AUDIO_CLOSE_PLAYER)).toBeTruthy();
  });
});
