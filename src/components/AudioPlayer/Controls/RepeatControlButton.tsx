import React, { useContext, useState } from 'react';

import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import RemainingRangeCount from '../RemainingRangeCount';
import RepeatAudioModal from '../RepeatAudioModal/RepeatAudioModal';
import { RepetitionMode } from '../RepeatAudioModal/SelectRepetitionMode';

import styles from './PlayerControls.module.scss';

import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import RepeatIcon from '@/icons/repeat.svg';
import { TestId } from '@/tests/test-ids';
import { logButtonClick } from '@/utils/eventLogger';
import { selectIsLoading } from 'src/xstate/actors/audioPlayer/selectors';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

const RepeatControlButton: React.FC = () => {
  const { t } = useTranslation('common');
  const audioService = useContext(AudioPlayerMachineContext);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const currentSurah = useSelector(audioService, (state) => state.context.surah);
  const isLoading = useSelector(audioService, selectIsLoading);
  const repeatActor = useSelector(audioService, (state) => state.context.repeatActor);
  const isInRepeatMode = Boolean(repeatActor);

  const onButtonClicked = (): void => {
    logButtonClick('audio_player_repeat');
    setIsModalOpen(true);
  };

  const rangeCycleActor = isInRepeatMode
    ? repeatActor.getSnapshot().context.rangeCycleActor
    : undefined;

  return (
    <>
      <button
        type="button"
        data-testid={TestId.AUDIO_REPEAT_BUTTON}
        aria-label={t('audio.player.manage-repeat-settings')}
        title={t('audio.player.manage-repeat-settings')}
        disabled={isLoading}
        onClick={onButtonClicked}
        className={classNames(styles.controlPill, styles.repeatPill, {
          [styles.repeatPillActive]: isInRepeatMode,
        })}
      >
        <span className={styles.repeatIcon} aria-hidden="true">
          {isLoading ? <Spinner size={SpinnerSize.Small} isCentered={false} /> : <RepeatIcon />}
        </span>
        <span className={styles.repeatLabel}>
          {t('audio.player.repeat-pill', undefined, { default: 'Hifz' })}
        </span>
        {isInRepeatMode && rangeCycleActor && (
          <span className={styles.repeatBadge} data-testid="audio-repeat-count">
            <RemainingRangeCount rangeActor={rangeCycleActor} />×
          </span>
        )}
      </button>
      {!isLoading && (
        <RepeatAudioModal
          defaultRepetitionMode={RepetitionMode.Range}
          chapterId={currentSurah ? currentSurah.toString() : ''}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
};

export default RepeatControlButton;
