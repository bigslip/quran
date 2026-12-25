import React, { useContext, useState } from 'react';

import * as RadixPopover from '@radix-ui/react-popover';
import { useSelector } from '@xstate/react';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './PlayerControls.module.scss';

import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import useDirection from '@/hooks/useDirection';
import CheckIcon from '@/icons/check.svg';
import { TestId } from '@/tests/test-ids';
import { logButtonClick, logValueChange } from '@/utils/eventLogger';
import { toLocalizedNumber } from '@/utils/locale';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import PreferenceGroup from 'types/auth/PreferenceGroup';

const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const SPEED_NUMBER_OPTIONS: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
};

export interface PlaybackSpeedControlProps {
  shouldUseModalZIndex?: boolean;
}

const PlaybackSpeedControl: React.FC<PlaybackSpeedControlProps> = ({
  shouldUseModalZIndex = false,
}) => {
  const { t, lang } = useTranslation('common');
  const direction = useDirection();
  const [isOpen, setIsOpen] = useState(false);
  const {
    actions: { onXstateSettingsChange },
    isLoading,
  } = usePersistPreferenceGroup();

  const audioService = useContext(AudioPlayerMachineContext);
  const currentPlaybackRate = useSelector(audioService, (state) => state.context.playbackRate);

  const formatSpeed = (rate: number): string =>
    `${toLocalizedNumber(rate, lang, false, SPEED_NUMBER_OPTIONS)}×`;

  const onPlaybackRateSelected = (playbackRate: number): void => {
    const previousPlaybackRate = currentPlaybackRate;
    logButtonClick('audio_player_menu_playback_item');
    logValueChange('audio_playback_rate', currentPlaybackRate, playbackRate);

    onXstateSettingsChange(
      'playbackRate',
      playbackRate,
      () =>
        audioService.send({
          type: 'SET_PLAYBACK_SPEED',
          playbackRate,
        }),
      () =>
        audioService.send({
          type: 'SET_PLAYBACK_SPEED',
          playbackRate: previousPlaybackRate,
        }),
      PreferenceGroup.AUDIO,
      () => setIsOpen(false),
    );
  };

  const formattedCurrentRate = formatSpeed(currentPlaybackRate);

  return (
    <RadixPopover.Root open={isOpen} onOpenChange={setIsOpen}>
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          data-testid={TestId.PLAYBACK_RATE_MENU}
          aria-label={`${t('audio.playback-speed')}: ${formattedCurrentRate}`}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className={classNames(styles.controlPill, styles.speedPill, {
            [styles.controlPillOpen]: isOpen,
          })}
        >
          {formattedCurrentRate}
        </button>
      </RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          dir={direction}
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className={classNames(styles.popoverContent, styles.speedPopover, {
            [styles.modalZIndex]: shouldUseModalZIndex,
          })}
        >
          <div className={styles.popoverHeader}>
            <p className={styles.popoverTitle}>{t('audio.playback-speed')}</p>
          </div>
          <div role="menu" aria-label={t('audio.playback-speed')} className={styles.speedList}>
            {PLAYBACK_RATES.map((rate) => {
              const isSelected = currentPlaybackRate === rate;
              const speedText = formatSpeed(rate);
              return (
                <button
                  key={rate}
                  type="button"
                  role="menuitem"
                  data-selected={isSelected ? 'true' : 'false'}
                  aria-current={isSelected ? 'true' : undefined}
                  disabled={isLoading}
                  className={classNames(styles.speedOption, {
                    [styles.speedOptionSelected]: isSelected,
                  })}
                  onClick={() => onPlaybackRateSelected(rate)}
                >
                  <span className={styles.speedOptionLabel}>
                    {rate === 1 ? (
                      <>
                        <span>{t('audio.playback-normal')}</span>
                        <span className={styles.speedOptionSub}>{speedText}</span>
                      </>
                    ) : (
                      speedText
                    )}
                  </span>
                  {isSelected &&
                    (isLoading ? (
                      <Spinner size={SpinnerSize.Small} isCentered={false} />
                    ) : (
                      <CheckIcon className={styles.checkIcon} aria-hidden="true" />
                    ))}
                </button>
              );
            })}
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
};

export default PlaybackSpeedControl;
