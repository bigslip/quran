import React from 'react';

import classNames from 'classnames';

import styles from './LivingAyahCard.module.scss';

export interface AudioWaveformProps {
  isPlaying: boolean;
}

const WAVEFORM_BARS = [
  { id: 'bar-1', height: 5 },
  { id: 'bar-2', height: 10 },
  { id: 'bar-3', height: 7 },
  { id: 'bar-4', height: 13 },
  { id: 'bar-5', height: 8 },
  { id: 'bar-6', height: 11 },
  { id: 'bar-7', height: 6 },
];

const AudioWaveform: React.FC<AudioWaveformProps> = React.memo(
  ({ isPlaying }): JSX.Element => (
    <span
      className={classNames(styles.waveform, { [styles.waveformActive]: isPlaying })}
      aria-hidden="true"
      data-testid="living-ayah-waveform"
    >
      {WAVEFORM_BARS.map((bar) => (
        <span
          key={bar.id}
          className={styles.waveformBar}
          style={{ blockSize: `${bar.height}px` }}
        />
      ))}
    </span>
  ),
);

AudioWaveform.displayName = 'AudioWaveform';

export default AudioWaveform;
