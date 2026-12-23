import React, { useCallback, useContext } from 'react';

import { useSelector as useXstateSelector } from '@xstate/react';
import useTranslation from 'next-translate/useTranslation';

import AudioWaveform from './AudioWaveform';
import styles from './LivingAyahCard.module.scss';

import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import PauseIcon from '@/icons/pause.svg';
import PlayIcon from '@/icons/play-arrow.svg';
import { logButtonClick } from '@/utils/eventLogger';
import { toLocalizedNumber } from '@/utils/locale';
import {
  selectIsVerseBeingPlayed,
  selectIsVerseLoading,
} from 'src/xstate/actors/audioPlayer/selectors';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';

export interface LivingAyahListenButtonProps {
  chapter: number;
  verse: number;
  verseKey: string;
  surahName: string;
}

const renderListenIcon = (isLoading: boolean, isPlaying: boolean): JSX.Element => {
  if (isLoading) {
    return <Spinner size={SpinnerSize.Small} className={styles.listenSpinner} />;
  }
  if (isPlaying) {
    return <PauseIcon />;
  }
  return <PlayIcon />;
};

const LivingAyahListenButton: React.FC<LivingAyahListenButtonProps> = React.memo(
  ({ chapter, verse, verseKey, surahName }): JSX.Element => {
    const { t, lang } = useTranslation('home');
    const audioService = useContext(AudioPlayerMachineContext);
    const isPlaying = useXstateSelector(audioService, (state) =>
      state ? selectIsVerseBeingPlayed(state, verseKey) : false,
    );
    const isLoading = useXstateSelector(audioService, (state) =>
      state ? selectIsVerseLoading(state, verseKey) : false,
    );

    const handleToggleAudio = useCallback(() => {
      if (isLoading) {
        return;
      }
      if (isPlaying) {
        logButtonClick('homepage_hero_pause_ayah', { verseKey });
        audioService.send({ type: 'TOGGLE' });
        return;
      }
      logButtonClick('homepage_hero_listen_ayah', { verseKey });
      audioService.send({ type: 'PLAY_AYAH', surah: chapter, ayahNumber: verse });
    }, [audioService, chapter, isLoading, isPlaying, verse, verseKey]);

    const localizedAyah = toLocalizedNumber(verse, lang);
    const ariaLabel = isLoading
      ? t('hero.loading-ayah-audio', null, { default: 'Loading recitation' })
      : t(
          isPlaying ? 'hero.pause-ayah-aria' : 'hero.listen-ayah-aria',
          {
            surah: surahName,
            ayah: localizedAyah,
          },
          {
            default: isPlaying
              ? `Pause recitation of Surah ${surahName}, Ayah ${localizedAyah}`
              : `Listen to Surah ${surahName}, Ayah ${localizedAyah}`,
          },
        );

    return (
      <button
        type="button"
        className={styles.listenButton}
        onClick={handleToggleAudio}
        disabled={isLoading}
        aria-pressed={isPlaying}
        aria-busy={isLoading}
        aria-label={ariaLabel}
        data-testid="living-ayah-listen-btn"
      >
        <span className={styles.listenIcon} aria-hidden="true">
          {renderListenIcon(isLoading, isPlaying)}
        </span>
        <span className={styles.listenLabel}>
          {t(isPlaying ? 'hero.pause-ayah' : 'hero.listen-ayah', null, {
            default: isPlaying ? 'Pause' : 'Listen',
          })}
        </span>
        <AudioWaveform isPlaying={isPlaying} />
      </button>
    );
  },
);

LivingAyahListenButton.displayName = 'LivingAyahListenButton';

export default LivingAyahListenButton;
