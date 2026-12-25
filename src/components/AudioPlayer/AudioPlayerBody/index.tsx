import React, { useContext, useEffect } from 'react';

import { useSelector } from '@xstate/react';
import classNames from 'classnames';

import AudioKeyBoardListeners from '../AudioKeyboardListeners';
import AudioPlayerSlider from '../AudioPlayerSlider';
import { DockUtilityControls } from '../Controls';
import PlaybackControls from '../PlaybackControls';
import RadioPlaybackControl from '../RadioPlaybackControl';
import { QuickReciterPopover } from '../ReciterSwitcher';

import styles from './AudioPlayerBody.module.scss';

import { useOnboarding } from '@/components/Onboarding/OnboardingProvider';
import OnboardingGroup from '@/types/OnboardingGroup';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

interface AudioPlayerBodyProps {
  isEmbedded?: boolean;
}

const AudioPlayerBody = ({ isEmbedded }: AudioPlayerBodyProps): JSX.Element => {
  const audioService = useContext(AudioPlayerMachineContext);
  const isRadioMode = useSelector(audioService, (state) => !!state.context.radioActor);
  const { isActive, activeStepGroup, activeStepIndex, nextStep } = useOnboarding();

  // If the user is in the reading experience onboarding and clicked on the play button, then we should automatically go to the next step when the audio player is mounted.
  useEffect(() => {
    if (
      isActive &&
      activeStepGroup === OnboardingGroup.READING_EXPERIENCE &&
      activeStepIndex === 1
    ) {
      nextStep();
    }
  }, [isActive, activeStepGroup, activeStepIndex, nextStep]);

  return (
    <div
      className={classNames(styles.dockBody, {
        [styles.embeddedDockBody]: isEmbedded,
      })}
    >
      <AudioKeyBoardListeners
        togglePlaying={() => audioService.send('TOGGLE')}
        isAudioPlayerHidden={false}
      />
      {!isRadioMode && (
        <div className={styles.sliderRegion}>
          <AudioPlayerSlider isEmbedded={isEmbedded} />
        </div>
      )}
      <div
        className={classNames(styles.controlsRegion, {
          [styles.controlsWithReciter]: !isRadioMode,
          [styles.controlsEmbedded]: !isRadioMode && isEmbedded,
        })}
      >
        {isRadioMode ? (
          <RadioPlaybackControl radioActor={audioService.getSnapshot().context.radioActor} />
        ) : (
          <>
            <div className={styles.reciterSlot}>
              <QuickReciterPopover isEmbedded={isEmbedded} />
            </div>
            <div className={styles.playbackSlot}>
              <PlaybackControls isEmbedded={isEmbedded} />
            </div>
            <div className={styles.utilitySlot}>
              <DockUtilityControls isEmbedded={isEmbedded} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AudioPlayerBody;
