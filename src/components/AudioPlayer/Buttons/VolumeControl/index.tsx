import React, { useContext, useRef, useState } from 'react';

import * as RadixPopover from '@radix-ui/react-popover';
import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './VolumeControl.module.scss';

import Slider, { Direction, SliderVariant } from '@/dls/Slider';
import useDirection from '@/hooks/useDirection';
import NoSoundIcon from '@/icons/no-sound.svg';
import VolumeDownIcon from '@/icons/volume-down.svg';
import VolumeUpIcon from '@/icons/volume-up.svg';
import { logValueChange } from '@/utils/eventLogger';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

const getVolumeIcon = (volumePercent: number): JSX.Element => {
  if (volumePercent < 1) return <NoSoundIcon aria-hidden="true" />;
  if (volumePercent < 50) return <VolumeDownIcon aria-hidden="true" />;
  return <VolumeUpIcon aria-hidden="true" />;
};

export interface VolumeControlProps {
  shouldUseModalZIndex?: boolean;
  isEmbedded?: boolean;
}

const VolumeControl: React.FC<VolumeControlProps> = ({
  shouldUseModalZIndex = false,
  isEmbedded = false,
}) => {
  const direction = useDirection();
  const { t } = useTranslation('common');
  const audioService = useContext(AudioPlayerMachineContext);
  const volume = useSelector(audioService, (state) => state.context.volume);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const lastNonZeroVolumeRef = useRef<number>(volume > 0 ? volume : 1);

  const volumePercent = Math.round(volume * 100);
  const isMuted = volumePercent < 1;

  if (volume > 0) {
    lastNonZeroVolumeRef.current = volume;
  }

  const handleVolumeChange = ([newVolume]: number[]): void => {
    logValueChange('audio_player_volume', volume, newVolume);
    audioService.send({
      type: 'UPDATE_VOLUME',
      volume: newVolume / 100,
    });
  };

  const handleMuteToggle = (): void => {
    const nextVolume = isMuted ? lastNonZeroVolumeRef.current || 1 : 0;
    logValueChange('audio_player_volume', volume, Math.round(nextVolume * 100));
    audioService.send({
      type: 'UPDATE_VOLUME',
      volume: nextVolume,
    });
  };

  const volumeLabel = t('audio.player.volume-control');
  const muteLabel = isMuted
    ? t('audio.player.unmute', undefined, { default: 'Unmute' })
    : t('audio.player.mute', undefined, { default: 'Mute' });
  const icon = getVolumeIcon(volumePercent);

  const renderSlider = (sliderClassName: string): JSX.Element => (
    <Slider
      min={0}
      max={100}
      step={1}
      label={volumeLabel}
      direction={direction as Direction}
      value={[volumePercent]}
      onValueChange={handleVolumeChange}
      variant={SliderVariant.Primary}
      className={sliderClassName}
      trackClassName={styles.track}
      rangeClassName={styles.range}
      thumbClassName={styles.thumb}
    />
  );

  const popoverControl = (
    <RadixPopover.Root open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          aria-label={volumeLabel}
          title={volumeLabel}
          aria-haspopup="dialog"
          aria-expanded={isPopoverOpen}
          data-testid="audio-volume-popover-trigger"
          className={classNames(styles.volumeButton, {
            [styles.volumeButtonOpen]: isPopoverOpen,
          })}
        >
          {icon}
        </button>
      </RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          dir={direction}
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className={classNames(styles.popoverContent, {
            [styles.modalZIndex]: shouldUseModalZIndex,
          })}
        >
          {renderSlider(styles.popoverSlider)}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );

  if (isEmbedded) {
    return <div className={styles.embeddedVolumeRoot}>{popoverControl}</div>;
  }

  return (
    <div className={styles.volumeRoot}>
      <div className={styles.desktopInline}>
        <button
          type="button"
          aria-label={muteLabel}
          title={muteLabel}
          onClick={handleMuteToggle}
          data-testid="audio-volume-mute-toggle"
          className={styles.volumeButton}
        >
          {icon}
        </button>
        {renderSlider(styles.inlineSlider)}
      </div>
      <div className={styles.tabletPopover}>{popoverControl}</div>
    </div>
  );
};

export default VolumeControl;
