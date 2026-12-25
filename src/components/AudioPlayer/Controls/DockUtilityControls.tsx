import React from 'react';

import classNames from 'classnames';

import CloseButton from '../Buttons/CloseButton';
import DownloadAudioButton from '../Buttons/DownloadAudioButton';
import VolumeControl from '../Buttons/VolumeControl';

import ExperiencePopoverButton from './ExperiencePopoverButton';
import PlaybackSpeedControl from './PlaybackSpeedControl';
import styles from './PlayerControls.module.scss';
import RepeatControlButton from './RepeatControlButton';

export interface DockUtilityControlsProps {
  isEmbedded?: boolean;
  className?: string;
}

const DockUtilityControls: React.FC<DockUtilityControlsProps> = ({
  isEmbedded = false,
  className,
}) => (
  <div
    className={classNames(
      styles.utilityRail,
      {
        [styles.embeddedUtilityRail]: isEmbedded,
      },
      className,
    )}
  >
    <PlaybackSpeedControl shouldUseModalZIndex={isEmbedded} />
    {!isEmbedded && <RepeatControlButton />}
    {!isEmbedded && <ExperiencePopoverButton shouldUseModalZIndex={isEmbedded} />}
    <VolumeControl shouldUseModalZIndex={isEmbedded} isEmbedded={isEmbedded} />
    <DownloadAudioButton />
    <CloseButton />
  </div>
);

export default DockUtilityControls;
