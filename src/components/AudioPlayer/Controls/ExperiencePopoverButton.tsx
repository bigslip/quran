import React, { useState } from 'react';

import * as RadixPopover from '@radix-ui/react-popover';
import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useSelector } from 'react-redux';

import ExperienceHelpText from './ExperienceHelpText';
import styles from './PlayerControls.module.scss';

import Checkbox from '@/dls/Forms/Checkbox/Checkbox';
import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import useDirection from '@/hooks/useDirection';
import FilterBarIcon from '@/icons/filter-bar.svg';
import {
  selectEnableAutoScrolling,
  selectShowTooltipWhenPlayingAudio,
  setEnableAutoScrolling,
  setShowTooltipWhenPlayingAudio,
} from '@/redux/slices/AudioPlayer/state';
import { selectTooltipContentType } from '@/redux/slices/QuranReader/readingPreferences';
import { TestId } from '@/tests/test-ids';
import { logButtonClick, logValueChange } from '@/utils/eventLogger';
import PreferenceGroup from 'types/auth/PreferenceGroup';

export interface ExperiencePopoverButtonProps {
  shouldUseModalZIndex?: boolean;
}

const ExperiencePopoverButton: React.FC<ExperiencePopoverButtonProps> = ({
  shouldUseModalZIndex = false,
}) => {
  const { t } = useTranslation('common');
  const direction = useDirection();
  const [isOpen, setIsOpen] = useState(false);

  const {
    isLoading,
    actions: { onSettingsChange },
  } = usePersistPreferenceGroup();

  const enableAutoScrolling = useSelector(selectEnableAutoScrolling);
  const showTooltipWhenPlayingAudio = useSelector(selectShowTooltipWhenPlayingAudio);
  const showTooltipFor = useSelector(selectTooltipContentType);

  const onEnableAutoScrollingChange = (newValue: boolean): void => {
    logValueChange('audio_settings_auto_scrolling_enabled', !newValue, newValue);
    onSettingsChange(
      'enableAutoScrolling',
      newValue,
      setEnableAutoScrolling(newValue),
      setEnableAutoScrolling(enableAutoScrolling),
      PreferenceGroup.AUDIO,
    );
  };

  const onShowTooltipWhenPlayingAudioChange = (newValue: boolean): void => {
    logValueChange('audio_settings_show_tooltip_when_playing_audio', !newValue, newValue);
    onSettingsChange(
      'showTooltipWhenPlayingAudio',
      newValue,
      setShowTooltipWhenPlayingAudio(newValue),
      setShowTooltipWhenPlayingAudio(showTooltipWhenPlayingAudio),
      PreferenceGroup.AUDIO,
    );
  };

  return (
    <RadixPopover.Root
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) logButtonClick('audio_player_overflow_menu_experience');
        setIsOpen(nextOpen);
      }}
    >
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          data-testid={TestId.AUDIO_EXPERIENCE_BUTTON}
          aria-label={t('audio.experience')}
          title={t('audio.experience')}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={classNames(styles.iconButton, {
            [styles.iconButtonOpen]: isOpen,
          })}
        >
          <FilterBarIcon aria-hidden="true" />
          {enableAutoScrolling && <span className={styles.activeDot} aria-hidden="true" />}
        </button>
      </RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          dir={direction}
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className={classNames(styles.popoverContent, styles.experiencePopover, {
            [styles.modalZIndex]: shouldUseModalZIndex,
          })}
        >
          <div className={styles.popoverHeader}>
            <p className={styles.popoverTitle}>{t('audio.experience')}</p>
            {isLoading && <Spinner size={SpinnerSize.Small} isCentered={false} />}
          </div>
          <div className={styles.experienceBody}>
            <div className={styles.experienceRow}>
              <Checkbox
                checked={enableAutoScrolling}
                id="auto-scrolling"
                name="auto-scrolling"
                label={t('audio.auto-scroll.title')}
                onChange={onEnableAutoScrollingChange}
                disabled={isLoading}
              />
            </div>
            <div className={styles.experienceRow}>
              <Checkbox
                checked={showTooltipWhenPlayingAudio}
                id="show-tooltip"
                name="show-tooltip"
                label={t('settings.show-tooltip-when-playing-audio')}
                onChange={onShowTooltipWhenPlayingAudioChange}
                disabled={isLoading || (showTooltipFor && showTooltipFor.length === 0)}
              />
              <ExperienceHelpText showTooltipFor={showTooltipFor} />
            </div>
          </div>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
};

export default ExperiencePopoverButton;
