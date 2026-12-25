import React, { useContext } from 'react';

import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './AudioPlayerSlider.module.scss';

import Slider, { Direction } from '@/dls/Slider';
import useDirection from '@/hooks/useDirection';
import { logEvent } from '@/utils/eventLogger';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

interface AudioPlayerSliderProps extends React.HTMLAttributes<HTMLDivElement> {
  isEmbedded?: boolean;
}

const getBufferedPercentage = (downloadProgress: number, duration: number): number => {
  if (!duration || duration <= 0) return 0;
  return Math.min(100, Math.max(0, (downloadProgress / duration) * 100));
};

const AudioPlayerSlider = ({
  isEmbedded,
  className,
  ...props
}: AudioPlayerSliderProps): JSX.Element => {
  const { t } = useTranslation('common');
  const direction = useDirection();

  const audioService = useContext(AudioPlayerMachineContext);
  const elapsed = useSelector(audioService, (state) => state.context.elapsed);
  const downloadProgress = useSelector(audioService, (state) => state.context.downloadProgress);
  const duration = useSelector(audioService, (state) => state.context.duration);

  const bufferedPercent = getBufferedPercentage(downloadProgress, duration);

  return (
    <div
      className={classNames(className, styles.container, {
        [styles.embeddedContainer]: isEmbedded,
      })}
      {...props}
    >
      <div className={styles.scrubberWrap}>
        <Slider
          label={t('audio.player.seek', undefined, { default: 'Audio progress' })}
          value={[elapsed]}
          onValueChange={([newTimestamp]) => {
            logEvent('audio_player_slider_value_change');
            audioService.send({ type: 'SEEK_TO', timestamp: newTimestamp });
          }}
          max={duration}
          direction={direction as Direction}
          className={styles.slider}
          trackClassName={styles.track}
          rangeClassName={styles.range}
          thumbClassName={styles.thumb}
          trackOverlay={
            <div
              className={styles.bufferedTrack}
              style={{ inlineSize: `${bufferedPercent}%` }}
              aria-hidden="true"
            />
          }
        />
      </div>
    </div>
  );
};

export default AudioPlayerSlider;
