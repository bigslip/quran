import React from 'react';

import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

import AudioKeyBoardListeners from './AudioKeyboardListeners';

import { Direction } from '@/utils/locale';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

let hotkeyCallbacks: Record<string, (e: unknown) => void> = {};
const mockDirection = vi.fn(() => Direction.LTR);

vi.mock('react-hotkeys-hook', () => ({
  useHotkeys: (key: string, callback: (e: unknown) => void, options: { enabled?: boolean }) => {
    if (options?.enabled !== false) {
      hotkeyCallbacks[key] = callback;
    }
  },
}));

vi.mock('@/hooks/useDirection', () => ({
  default: () => mockDirection(),
}));

vi.mock('@/utils/eventLogger', () => ({
  logEvent: vi.fn(),
}));

describe('AudioKeyboardListeners', () => {
  beforeEach(() => {
    mockDirection.mockReturnValue(Direction.LTR);
  });

  afterEach(() => {
    cleanup();
    hotkeyCallbacks = {};
  });

  it('triggers togglePlaying when Space is pressed outside interactive elements', () => {
    const togglePlaying = vi.fn();
    const mockAudioService = { send: vi.fn() };

    render(
      <AudioPlayerMachineContext.Provider
        value={mockAudioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <AudioKeyBoardListeners togglePlaying={togglePlaying} isAudioPlayerHidden={false} />
      </AudioPlayerMachineContext.Provider>,
    );

    const spaceHandler = hotkeyCallbacks.space;
    expect(spaceHandler).toBeDefined();

    const mockEvent = {
      target: document.createElement('div'),
      preventDefault: vi.fn(),
    };
    spaceHandler(mockEvent);

    expect(mockEvent.preventDefault).toHaveBeenCalled();
    expect(togglePlaying).toHaveBeenCalled();
  });

  it('does NOT trigger togglePlaying when Space is pressed inside a button', () => {
    const togglePlaying = vi.fn();
    const mockAudioService = { send: vi.fn() };

    render(
      <AudioPlayerMachineContext.Provider
        value={mockAudioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <AudioKeyBoardListeners togglePlaying={togglePlaying} isAudioPlayerHidden={false} />
      </AudioPlayerMachineContext.Provider>,
    );

    const spaceHandler = hotkeyCallbacks.space;
    const button = document.createElement('button');
    const mockEvent = {
      target: button,
      preventDefault: vi.fn(),
    };
    spaceHandler(mockEvent);

    expect(mockEvent.preventDefault).not.toHaveBeenCalled();
    expect(togglePlaying).not.toHaveBeenCalled();
  });

  it('maps ArrowRight to NEXT_AYAH and ArrowLeft to PREV_AYAH in LTR', () => {
    const togglePlaying = vi.fn();
    const mockAudioService = { send: vi.fn() };

    render(
      <AudioPlayerMachineContext.Provider
        value={mockAudioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <AudioKeyBoardListeners togglePlaying={togglePlaying} isAudioPlayerHidden={false} />
      </AudioPlayerMachineContext.Provider>,
    );

    const rightEvent = { preventDefault: vi.fn() };
    hotkeyCallbacks.right(rightEvent);
    expect(rightEvent.preventDefault).toHaveBeenCalled();
    expect(mockAudioService.send).toHaveBeenCalledWith({ type: 'NEXT_AYAH' });

    const leftEvent = { preventDefault: vi.fn() };
    hotkeyCallbacks.left(leftEvent);
    expect(leftEvent.preventDefault).toHaveBeenCalled();
    expect(mockAudioService.send).toHaveBeenCalledWith({ type: 'PREV_AYAH' });
  });

  it('maps ArrowLeft to NEXT_AYAH and ArrowRight to PREV_AYAH in RTL', () => {
    mockDirection.mockReturnValue(Direction.RTL);
    const togglePlaying = vi.fn();
    const mockAudioService = { send: vi.fn() };

    render(
      <AudioPlayerMachineContext.Provider
        value={mockAudioService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        <AudioKeyBoardListeners togglePlaying={togglePlaying} isAudioPlayerHidden={false} />
      </AudioPlayerMachineContext.Provider>,
    );

    const leftEvent = { preventDefault: vi.fn() };
    hotkeyCallbacks.left(leftEvent);
    expect(leftEvent.preventDefault).toHaveBeenCalled();
    expect(mockAudioService.send).toHaveBeenCalledWith({ type: 'NEXT_AYAH' });

    const rightEvent = { preventDefault: vi.fn() };
    hotkeyCallbacks.right(rightEvent);
    expect(rightEvent.preventDefault).toHaveBeenCalled();
    expect(mockAudioService.send).toHaveBeenCalledWith({ type: 'PREV_AYAH' });
  });
});
