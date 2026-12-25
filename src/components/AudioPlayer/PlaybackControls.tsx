import React, { useContext } from 'react';

import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import { useRouter } from 'next/router';
import useTranslation from 'next-translate/useTranslation';

import PlayPauseButton from './Buttons/PlayPauseButton';
import styles from './PlaybackControls.module.scss';
import SeekButton, { SeekButtonType } from './SeekButton';

import useGetChaptersData from '@/hooks/useGetChaptersData';
import { secondsFormatter } from '@/utils/datetime';
import { selectIsLoading } from 'src/xstate/actors/audioPlayer/selectors';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

interface PlaybackControlsProps extends React.HTMLAttributes<HTMLDivElement> {
  isEmbedded?: boolean;
}

const PlaybackControls = ({
  isEmbedded,
  className,
  ...props
}: PlaybackControlsProps): JSX.Element => {
  const router = useRouter();
  const { locale } = router;
  const audioService = useContext(AudioPlayerMachineContext);
  const isLoading = useSelector(audioService, selectIsLoading);
  const elapsed = useSelector(audioService, (state) => state.context.elapsed);
  const duration = useSelector(audioService, (state) => state.context.duration);
  const { lang } = useTranslation('common');
  const chaptersData = useGetChaptersData(lang);
  const activeLocale = locale || lang;

  return (
    <div
      className={classNames(className, styles.container, {
        [styles.embeddedContainer]: isEmbedded,
      })}
      {...props}
    >
      <span className={styles.timestamp} data-testid="audio-elapsed">
        {secondsFormatter(elapsed, activeLocale)}
      </span>
      <div className={styles.transportGroup}>
        <div className={styles.actionItem}>
          <SeekButton
            type={SeekButtonType.PrevAyah}
            isLoading={isLoading}
            chaptersData={chaptersData}
          />
        </div>
        <div className={styles.actionItem}>
          <PlayPauseButton />
        </div>
        <div className={styles.actionItem}>
          <SeekButton
            type={SeekButtonType.NextAyah}
            isLoading={isLoading}
            chaptersData={chaptersData}
          />
        </div>
      </div>
      <span className={styles.timestamp} data-testid="audio-duration">
        {secondsFormatter(duration, activeLocale)}
      </span>
    </div>
  );
};

export default PlaybackControls;
