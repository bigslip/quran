import { useCallback, useContext } from 'react';

import { useHotkeys, Options } from 'react-hotkeys-hook';

import useDirection from '@/hooks/useDirection';
import { logEvent } from '@/utils/eventLogger';
import { Direction } from '@/utils/locale';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

interface AudioKeyBoardListenersProps {
  togglePlaying: () => void;
  isAudioPlayerHidden: boolean;
}

const isInteractiveElement = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  const interactiveTags = ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'];
  return (
    interactiveTags.includes(target.tagName) ||
    target.isContentEditable ||
    target.getAttribute('role') === 'button'
  );
};

const AudioKeyBoardListeners = ({
  togglePlaying,
  isAudioPlayerHidden,
}: AudioKeyBoardListenersProps): JSX.Element => {
  const audioService = useContext(AudioPlayerMachineContext);
  const direction = useDirection();
  const isRtl = direction === Direction.RTL;

  const toggleAudioPlayer = useCallback(
    (event: KeyboardEvent) => {
      if (isInteractiveElement(event.target)) {
        return;
      }
      logEvent('audio_player_toggle_keyboard_shortcut');
      event.preventDefault();
      togglePlaying();
    },
    [togglePlaying],
  );

  const handleRightArrow = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      if (isRtl) {
        logEvent('audio_player_bwd_keyboard_shortcut');
        audioService.send({ type: 'PREV_AYAH' });
      } else {
        logEvent('audio_player_fwd_keyboard_shortcut');
        audioService.send({ type: 'NEXT_AYAH' });
      }
    },
    [audioService, isRtl],
  );

  const handleLeftArrow = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      if (isRtl) {
        logEvent('audio_player_fwd_keyboard_shortcut');
        audioService.send({ type: 'NEXT_AYAH' });
      } else {
        logEvent('audio_player_bwd_keyboard_shortcut');
        audioService.send({ type: 'PREV_AYAH' });
      }
    },
    [audioService, isRtl],
  );

  const options = { enabled: !isAudioPlayerHidden } as Options;
  useHotkeys('space', toggleAudioPlayer, options, [togglePlaying]);
  useHotkeys('right', handleRightArrow, options, [handleRightArrow]);
  useHotkeys('left', handleLeftArrow, options, [handleLeftArrow]);
  return <></>;
};

export default AudioKeyBoardListeners;
